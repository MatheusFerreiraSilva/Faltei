import React, { useEffect, useMemo, useState } from 'react';
import { Check, FileCode2, FileUp, ShieldCheck, Sparkles } from 'lucide-react';
import {
  CatalogDiffItem,
  CatalogoDisciplina,
  PeriodoId,
  SemestreConfig,
} from '../types/domain';
import { diffCatalogs, formatDatePtBr, getPeriodoStyle, normalizeBlocosFromHorarios } from '../utils/attendance';
import { parseStructuredCatalogInput } from '../utils/catalogImport';

interface AdminCatalogPanelProps {
  semestreConfig: SemestreConfig;
  catalogo: CatalogoDisciplina[];
  onUpdateSemestreConfig: (config: SemestreConfig) => Promise<void>;
  onPublishCatalogUpdate: (
    nextSemestre: SemestreConfig,
    nextDisciplinas: CatalogoDisciplina[]
  ) => Promise<void>;
}

const PERIODOS: PeriodoId[] = ['1', '2', '3', '4', '5', '6', '7', '8', 'optativa'];

const SAMPLE_CSV_TEMPLATE = `id,semestreId,nome,periodo,cargaHorariaTotal,divisaoDiferente,horarios
unirio_2027_1_p4_semiologia,2027.1,Semiologia Médica,4,120,true,1@08:00-12:00|3@13:00-15:00
unirio_2027_1_p4_patologia,2027.1,Patologia Especial I,4,80,false,2@08:00-12:00`;

export const AdminCatalogPanel: React.FC<AdminCatalogPanelProps> = ({
  semestreConfig,
  catalogo,
  onUpdateSemestreConfig,
  onPublishCatalogUpdate,
}) => {
  const [adminInicio, setAdminInicio] = useState(semestreConfig.dataInicio);
  const [adminFim, setAdminFim] = useState(semestreConfig.dataFim);
  const [novoFeriadoData, setNovoFeriadoData] = useState('');
  const [novoFeriadoNome, setNovoFeriadoNome] = useState('');
  const [adminSaving, setAdminSaving] = useState(false);
  const [adminStatusMsg, setAdminStatusMsg] = useState<string | null>(null);

  const [semestreHint, setSemestreHint] = useState('2027.1');
  const [catalogText, setCatalogText] = useState('');
  const [parsingCatalog, setParsingCatalog] = useState(false);
  const [parseCatalogError, setParseCatalogError] = useState<string | null>(null);
  const [extractedPayload, setExtractedPayload] = useState<{
    semestre: SemestreConfig;
    disciplinas: CatalogoDisciplina[];
  } | null>(null);

  useEffect(() => {
    setAdminInicio(semestreConfig.dataInicio);
    setAdminFim(semestreConfig.dataFim);
  }, [semestreConfig.dataFim, semestreConfig.dataInicio]);

  const diffPreview: CatalogDiffItem[] = useMemo(() => {
    if (!extractedPayload) return [];
    return diffCatalogs(catalogo, extractedPayload.disciplinas);
  }, [catalogo, extractedPayload]);

  const handleAdminSaveDates = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminSaving(true);
    setAdminStatusMsg(null);
    try {
      await onUpdateSemestreConfig({
        ...semestreConfig,
        dataInicio: adminInicio,
        dataFim: adminFim,
      });
      setAdminStatusMsg('Datas do semestre atualizadas no Firestore.');
    } finally {
      setAdminSaving(false);
    }
  };

  const handleAddFeriado = async () => {
    if (!novoFeriadoData || !novoFeriadoNome.trim()) return;
    setAdminSaving(true);
    try {
      const nextFeriados = [
        ...semestreConfig.feriados.filter((f) => f.data !== novoFeriadoData),
        { data: novoFeriadoData, nome: novoFeriadoNome.trim() },
      ].sort((a, b) => a.data.localeCompare(b.data));
      await onUpdateSemestreConfig({ ...semestreConfig, feriados: nextFeriados });
      setNovoFeriadoData('');
      setNovoFeriadoNome('');
    } finally {
      setAdminSaving(false);
    }
  };

  const handleRemoveFeriado = async (dataStr: string) => {
    setAdminSaving(true);
    try {
      await onUpdateSemestreConfig({
        ...semestreConfig,
        feriados: semestreConfig.feriados.filter((f) => f.data !== dataStr),
      });
    } finally {
      setAdminSaving(false);
    }
  };

  const handleParseStructured = (rawInput: string) => {
    setParseCatalogError(null);
    setParsingCatalog(true);
    try {
      const fallbackSem: SemestreConfig = {
        id: semestreHint.trim() || '2027.1',
        nome: `${semestreHint.trim() || '2027.1'} — Medicina UNIRIO`,
        dataInicio: adminInicio || '2027-03-01',
        dataFim: adminFim || '2027-07-10',
        feriados: semestreConfig.feriados,
      };
      const parsed = parseStructuredCatalogInput(rawInput, fallbackSem);
      const nextSem = parsed.semestre || fallbackSem;
      const nextDiscs = parsed.disciplinas.map((d) => ({
        ...d,
        semestreId: nextSem.id,
        blocosAula: normalizeBlocosFromHorarios(d.horarios, '', d.id),
      }));
      setExtractedPayload({ semestre: nextSem, disciplinas: nextDiscs });
    } catch (err) {
      setParseCatalogError(err instanceof Error ? err.message : 'Erro ao processar arquivo JSON/CSV.');
    } finally {
      setParsingCatalog(false);
    }
  };

  const handleStructuredFileUpload = async (file: File) => {
    try {
      const text = await file.text();
      setCatalogText(text);
      handleParseStructured(text);
    } catch {
      setParseCatalogError('Falha ao ler arquivo selecionado.');
    }
  };

  const handleUpdateExtractedItem = (
    id: string,
    patch: Partial<Pick<CatalogoDisciplina, 'nome' | 'periodo' | 'cargaHorariaTotal'>>
  ) => {
    setExtractedPayload((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        disciplinas: prev.disciplinas.map((d) => (d.id === id ? { ...d, ...patch } : d)),
      };
    });
  };

  const handlePublishExtracted = async () => {
    if (!extractedPayload) return;
    setAdminSaving(true);
    try {
      await onPublishCatalogUpdate(extractedPayload.semestre, extractedPayload.disciplinas);
      setAdminStatusMsg(
        `Semestre ${extractedPayload.semestre.id} (${extractedPayload.disciplinas.length} disciplinas) publicado globalmente!`
      );
      setExtractedPayload(null);
      setCatalogText('');
    } finally {
      setAdminSaving(false);
    }
  };

  return (
    <section className="bento-card p-6 space-y-6 border-[#0E1A59]/35 dark:border-[#3B52B8]">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-[#EC1580]" aria-hidden="true" />
        <div>
          <h2 className="text-base font-black text-[#0E1A59] dark:text-[#F8FAFC]">
            Atualizar Semestre / Catálogo (Admin)
          </h2>
          <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
            Edite calendário, feriados e importe JSON/CSV estruturado com edição inline e diff antes de publicar.
          </p>
        </div>
      </div>

      <form onSubmit={handleAdminSaveDates} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <div>
          <label htmlFor="adm-inicio" className="block text-xs font-bold text-[#475569] dark:text-[#A5B4FC] mb-1">
            Início do semestre
          </label>
          <input
            id="adm-inicio"
            type="date"
            value={adminInicio}
            onChange={(e) => setAdminInicio(e.target.value)}
            className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]"
          />
        </div>
        <div>
          <label htmlFor="adm-fim" className="block text-xs font-bold text-[#475569] dark:text-[#A5B4FC] mb-1">
            Fim do semestre
          </label>
          <input
            id="adm-fim"
            type="date"
            value={adminFim}
            onChange={(e) => setAdminFim(e.target.value)}
            className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]"
          />
        </div>
        <button
          type="submit"
          disabled={adminSaving}
          className="min-h-[42px] rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6]"
        >
          Salvar calendário
        </button>
      </form>

      <div className="space-y-2.5 border-t-[1.5px] border-[#CBD5E1] dark:border-[#24368A] pt-4">
        <h3 className="text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
          Feriados e Pontos Facultativos
        </h3>
        <div className="flex flex-wrap gap-2">
          {semestreConfig.feriados.map((f) => (
            <div
              key={f.data}
              className="inline-flex items-center gap-2 rounded-full bg-[#E6E9F0]/60 dark:bg-[#142263] border border-[#CBD5E1] dark:border-[#24368A] px-3 py-1 text-xs"
            >
              <span className="font-mono tabular-nums font-bold text-[#0E1A59] dark:text-[#60A5FA]">
                {formatDatePtBr(f.data)}
              </span>
              <span className="text-[#475569] dark:text-[#A5B4FC]">{f.nome}</span>
              <button
                type="button"
                onClick={() => handleRemoveFeriado(f.data)}
                aria-label={`Remover feriado ${f.nome}`}
                className="text-[#EC1580] font-extrabold"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="date"
            aria-label="Data do novo feriado"
            value={novoFeriadoData}
            onChange={(e) => setNovoFeriadoData(e.target.value)}
            className="min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-mono text-[#0E1A59] dark:text-[#F8FAFC]"
          />
          <input
            type="text"
            aria-label="Nome do feriado"
            value={novoFeriadoNome}
            onChange={(e) => setNovoFeriadoNome(e.target.value)}
            placeholder="Nome do feriado"
            className="min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
          />
          <button
            type="button"
            onClick={handleAddFeriado}
            className="min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] bg-white dark:bg-[#142263] text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#94A3B8]"
          >
            + Cadastrar feriado
          </button>
        </div>
      </div>

      {/* Structured JSON / CSV Importer */}
      <div className="space-y-3 border-t-[1.5px] border-[#CBD5E1] dark:border-[#24368A] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] flex items-center gap-1.5">
            <FileCode2 className="w-4 h-4 text-[#EC1580]" aria-hidden="true" />
            <span>Importar Novo Semestre via JSON / CSV Estruturado</span>
          </h3>
          <button
            type="button"
            onClick={() => {
              setCatalogText(SAMPLE_CSV_TEMPLATE);
              setParseCatalogError(null);
            }}
            className="min-h-[32px] px-2.5 rounded-lg bg-[#E6E9F0] dark:bg-[#142263] text-[11px] font-extrabold text-[#0E1A59] dark:text-[#A5B4FC] inline-flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3 text-[#EC1580]" aria-hidden="true" />
            <span>Carregar modelo CSV</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="adm-sem-hint" className="block text-xs font-bold text-[#475569] dark:text-[#A5B4FC] mb-1">
              Identificador alvo
            </label>
            <input
              id="adm-sem-hint"
              type="text"
              value={semestreHint}
              onChange={(e) => setSemestreHint(e.target.value)}
              placeholder="2027.1"
              className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-mono text-[#0E1A59] dark:text-[#F8FAFC]"
            />
          </div>
          <div className="flex items-end">
            <label className="w-full min-h-[42px] rounded-xl border-[1.5px] border-dashed border-[#0E1A59]/40 dark:border-[#3B52B8] bg-[#E6E9F0]/60 dark:bg-[#142263] flex items-center justify-center gap-2 px-3 text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] cursor-pointer">
              <FileUp className="w-4 h-4" aria-hidden="true" />
              <span>{parsingCatalog ? 'Lendo arquivo...' : 'Upload JSON ou CSV'}</span>
              <input
                type="file"
                accept=".json,.csv,.txt,application/json,text/csv"
                disabled={parsingCatalog}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleStructuredFileUpload(f);
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <textarea
          rows={4}
          value={catalogText}
          onChange={(e) => setCatalogText(e.target.value)}
          placeholder="Cole aqui o JSON (array ou { semestre, disciplinas }) ou CSV (id,semestreId,nome,periodo,cargaHorariaTotal,divisaoDiferente,horarios)..."
          className="w-full rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] p-3 text-xs font-mono text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
        />
        {catalogText.trim() && (
          <button
            type="button"
            disabled={parsingCatalog}
            onClick={() => handleParseStructured(catalogText)}
            className="min-h-[40px] px-4 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6]"
          >
            {parsingCatalog ? 'Validando...' : 'Validar e gerar prévia comparativa (Diff)'}
          </button>
        )}

        {parseCatalogError && (
          <p
            role="alert"
            className="text-xs font-bold text-[#EC1580] dark:text-[#FF70B8] bg-[#FCE7F3] dark:bg-[#EC1580]/15 rounded-xl p-3"
          >
            {parseCatalogError}
          </p>
        )}

        {extractedPayload && (
          <div className="rounded-2xl border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] bg-[#E6E9F0]/50 dark:bg-[#142263] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
                  Prévia &amp; Edição Inline: {extractedPayload.semestre.nome} (
                  {extractedPayload.disciplinas.length} matérias)
                </p>
                <p className="text-xs font-mono tabular-nums text-[#475569] dark:text-[#A5B4FC]">
                  {diffPreview.filter((d) => d.status === 'added').length} novas ·{' '}
                  {diffPreview.filter((d) => d.status === 'updated').length} alteradas ·{' '}
                  {diffPreview.filter((d) => d.status === 'removed').length} removidas
                </p>
              </div>
              <button
                type="button"
                disabled={adminSaving}
                onClick={handlePublishExtracted}
                className="min-h-[42px] px-4 rounded-xl bg-[#EC1580] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#d11170]"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                Publicar Semestre Global (1 Clique)
              </button>
            </div>

            {/* Inline Visual Editor for extracted items */}
            <div className="max-h-56 overflow-y-auto space-y-1.5 text-xs">
              {extractedPayload.disciplinas.slice(0, 60).map((item) => {
                const diffItem = diffPreview.find((d) => d.id === item.id);
                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center rounded-xl bg-white dark:bg-[#0D1644] px-2.5 py-2 border border-[#CBD5E1] dark:border-[#24368A]"
                  >
                    <input
                      type="text"
                      aria-label="Nome da disciplina"
                      value={item.nome}
                      onChange={(e) =>
                        handleUpdateExtractedItem(item.id, { nome: e.target.value })
                      }
                      className="sm:col-span-6 min-h-[32px] rounded-lg border border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2 text-xs font-bold text-[#0E1A59] dark:text-[#F8FAFC]"
                    />
                    <select
                      aria-label="Período"
                      value={item.periodo}
                      onChange={(e) =>
                        handleUpdateExtractedItem(item.id, {
                          periodo: e.target.value as PeriodoId,
                        })
                      }
                      className="sm:col-span-3 min-h-[32px] rounded-lg border border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2 text-xs font-bold text-[#0E1A59] dark:text-[#F8FAFC]"
                    >
                      {PERIODOS.map((p) => (
                        <option key={p} value={p}>
                          {getPeriodoStyle(p).shortLabel}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      aria-label="Carga horária"
                      min={1}
                      max={1000}
                      value={item.cargaHorariaTotal}
                      onChange={(e) =>
                        handleUpdateExtractedItem(item.id, {
                          cargaHorariaTotal: Number(e.target.value) || 60,
                        })
                      }
                      className="sm:col-span-2 min-h-[32px] rounded-lg border border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2 text-xs font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]"
                    />
                    <span
                      className={`sm:col-span-1 text-right font-mono text-[10px] font-extrabold ${
                        diffItem?.status === 'added'
                          ? 'text-[#15803D] dark:text-emerald-300'
                          : diffItem?.status === 'updated'
                          ? 'text-[#B45309] dark:text-amber-300'
                          : 'text-[#475569] dark:text-[#94A3B8]'
                      }`}
                    >
                      {diffItem?.status === 'added'
                        ? '+NOVA'
                        : diffItem?.status === 'updated'
                        ? '~ALT'
                        : '=OK'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {adminStatusMsg && (
          <p className="text-xs font-bold text-[#15803D] dark:text-emerald-200 bg-[#DCFCE7] dark:bg-emerald-500/20 rounded-xl p-3">
            {adminStatusMsg}
          </p>
        )}
      </div>
    </section>
  );
};

export default AdminCatalogPanel;
