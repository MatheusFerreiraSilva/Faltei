import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  CheckSquare,
  Cloud,
  Layers,
  Pencil,
  Plus,
  Search,
  Settings,
  Square,
  Trash2,
  Users,
} from 'lucide-react';
import {
  CatalogoDisciplina,
  DiaSemana,
  DisciplinaComunidade,
  HorarioAula,
  PeriodoId,
  RegraModo,
  SemestreConfig,
  UserMateria,
  UserProfile,
} from '../types/domain';
import { DIA_SEMANA_LABELS, getPeriodoStyle } from '../utils/attendance';
import { searchCatalogoDisciplinas } from '../utils/catalogImport';
import {
  getEnrolledCountForMateria,
  resolveDisciplinaKey,
  slugifyDisciplinaNome,
} from '../utils/disciplinaKey';
import { PWAInstallButton } from './PWAInstallButton';

const AdminCatalogPanel = React.lazy(() => import('./AdminCatalogPanel'));

interface TabGradeProps {
  isAdmin: boolean;
  isPreviewMode: boolean;
  userProfile: UserProfile | null;
  semestreConfig: SemestreConfig;
  catalogo: CatalogoDisciplina[];
  materias: UserMateria[];
  comunidadeMap: Record<string, DisciplinaComunidade>;
  onImportPeriodo: (periodo: PeriodoId, selectedCatalogIds?: string[]) => Promise<number>;
  onAddMateria: (
    input: Omit<UserMateria, 'id' | 'userId' | 'semestreId' | 'createdAt' | 'updatedAt'>
  ) => Promise<UserMateria>;
  onDeleteMateria: (materiaId: string) => Promise<void>;
  onSelectMateria?: (materiaId: string) => void;
  onOpenConfig: () => void;
  onOpenGradeSemanal?: () => void;
  onUpdateSemestreConfig: (config: SemestreConfig) => Promise<void>;
  onPublishCatalogUpdate: (
    nextSemestre: SemestreConfig,
    nextDisciplinas: CatalogoDisciplina[]
  ) => Promise<void>;
}

const PERIODOS: PeriodoId[] = ['1', '2', '3', '4', '5', '6', '7', '8', 'optativa'];
const DIAS_OPCOES: DiaSemana[] = [1, 2, 3, 4, 5, 6];

export const TabGrade: React.FC<TabGradeProps> = ({
  isAdmin,
  isPreviewMode,
  userProfile,
  semestreConfig,
  catalogo,
  materias,
  comunidadeMap,
  onImportPeriodo,
  onAddMateria,
  onDeleteMateria,
  onSelectMateria,
  onOpenConfig,
  onOpenGradeSemanal,
  onUpdateSemestreConfig,
  onPublishCatalogUpdate,
}) => {
  // 1. Importação Rápida por Período com Checklist
  const [selectedPeriodoImport, setSelectedPeriodoImport] = useState<PeriodoId>(
    userProfile?.periodoAtual || '1'
  );
  const touchedPeriodoRef = useRef(false);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  // 2. Busca Instantânea de Optativas e Matérias Avulsas (86 disciplinas)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchDia, setSearchDia] = useState<DiaSemana | 'all'>('all');
  const [addingCatId, setAddingCatId] = useState<string | null>(null);

  // 3. Adicionar Aula Individualmente (3 passos)
  const [showAddForm, setShowAddForm] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [nome, setNome] = useState('');
  const [periodo, setPeriodo] = useState<PeriodoId>(userProfile?.periodoAtual || '4');
  const [horarios, setHorarios] = useState<HorarioAula[]>([
    { diaSemana: 1, horarioInicio: '08:00', horarioFim: '12:00', horas: 4 },
  ]);
  const [regraModo, setRegraModo] = useState<RegraModo>('horas_totais');
  const [cargaTotal, setCargaTotal] = useState<number>(64);
  const [pctLimite, setPctLimite] = useState<number>(userProfile?.percentualPadrao ?? 25);
  const touchedPctRef = useRef(false);
  const [cotaIsoladaPorDia, setCotaIsoladaPorDia] = useState<boolean>(false);
  const [encontrosTotais, setEncontrosTotais] = useState<number>(30);
  const [savingMateria, setSavingMateria] = useState(false);

  useEffect(() => {
    if (!touchedPeriodoRef.current && userProfile?.periodoAtual) {
      setSelectedPeriodoImport(userProfile.periodoAtual);
      setPeriodo(userProfile.periodoAtual);
    }
  }, [userProfile?.periodoAtual]);

  useEffect(() => {
    if (!touchedPctRef.current && userProfile?.percentualPadrao) {
      setPctLimite(userProfile.percentualPadrao);
    }
  }, [userProfile?.percentualPadrao]);

  const previewStyle = getPeriodoStyle(periodo);

  const catalogoFiltrado = useMemo(
    () => catalogo.filter((d) => d.periodo === selectedPeriodoImport),
    [catalogo, selectedPeriodoImport]
  );

  // Pre-check available mandatory subjects when switching period
  useEffect(() => {
    const map: Record<string, boolean> = {};
    for (const cat of catalogoFiltrado) {
      const jaNaGrade = materias.some((m) => m.catalogoId === cat.id || m.nome === cat.nome);
      map[cat.id] = !jaNaGrade;
    }
    setCheckedIds(map);
  }, [catalogoFiltrado, materias]);

  const selectedChecklistIds = useMemo(
    () =>
      catalogoFiltrado
        .filter((c) => checkedIds[c.id] && !materias.some((m) => m.catalogoId === c.id || m.nome === c.nome))
        .map((c) => c.id),
    [catalogoFiltrado, checkedIds, materias]
  );

  const searchResults = useMemo(
    () =>
      searchCatalogoDisciplinas(catalogo, {
        query: searchQuery,
        diaSemana: searchDia,
        periodo: 'all',
      }),
    [catalogo, searchDia, searchQuery]
  );

  const handleImportPeriodoClick = async () => {
    setImporting(true);
    setImportFeedback(null);
    try {
      const count = await onImportPeriodo(selectedPeriodoImport, selectedChecklistIds);
      setImportFeedback(
        count > 0
          ? `${count} matéria(s) do ${getPeriodoStyle(selectedPeriodoImport).label} adicionada(s) à sua grade.`
          : 'Todas as matérias selecionadas já estão na sua grade.'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleImportSingleCatalogo = async (cat: CatalogoDisciplina) => {
    setAddingCatId(cat.id);
    try {
      await onAddMateria({
        catalogoId: cat.id,
        disciplinaKey: cat.id,
        nome: cat.nome,
        local: '',
        periodo: cat.periodo,
        horarios: cat.horarios,
        blocosAula: cat.blocosAula,
        regraModo: cat.divisaoDiferente ? 'diferente_por_dia' : 'horas_totais',
        cargaHorariaTotal: cat.cargaHorariaTotal,
        percentualLimite: userProfile?.percentualPadrao ?? 25,
        cotaIsoladaPorDia: false,
      });
    } finally {
      setAddingCatId(null);
    }
  };

  const handleAddHorarioRow = () => {
    if (horarios.length >= 6) return;
    setHorarios((prev) => [
      ...prev,
      { diaSemana: 3, horarioInicio: '13:00', horarioFim: '15:00', horas: 2 },
    ]);
  };

  const handleSubmitManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || horarios.length === 0) return;
    setSavingMateria(true);
    try {
      await onAddMateria({
        disciplinaKey: slugifyDisciplinaNome(nome.trim()),
        nome: nome.trim(),
        local: '',
        periodo,
        horarios,
        regraModo,
        cargaHorariaTotal: cargaTotal,
        percentualLimite: pctLimite,
        cotaIsoladaPorDia,
        encontrosTotaisSemestre: encontrosTotais,
      });
      setNome('');
      setShowAddForm(false);
      setStep(1);
    } finally {
      setSavingMateria(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header + Quick Weekly Grid & PWA Install */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-black tracking-tight text-[#0E1A59] dark:text-[#F8FAFC] leading-tight">
            Montar grade e regras
          </h1>
          <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
            Catálogo ativo: {semestreConfig.nome} ({catalogo.length} disciplinas)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenGradeSemanal && (
            <button
              type="button"
              onClick={onOpenGradeSemanal}
              className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#0E1A59] dark:hover:border-[#60A5FA] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <CalendarClock className="w-4 h-4 text-[#EC1580]" aria-hidden="true" />
              <span>Ver Grade Semanal</span>
            </button>
          )}
          <div className="sm:hidden">
            <PWAInstallButton variant="compact" />
          </div>
        </div>
      </div>

      {/* Bento 0: Configurações de Conta, Nome & Preferências */}
      <section className="bento-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#E6E9F0] dark:bg-[#142263] text-[#0E1A59] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
            <Cloud className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
                {userProfile?.displayName || 'Estudante'}
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  isPreviewMode
                    ? 'bg-[#FEF3C7] text-[#B45309] dark:bg-amber-500/20 dark:text-amber-200'
                    : 'bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-500/20 dark:text-emerald-200'
                }`}
              >
                {isPreviewMode ? 'Preview local' : 'Sincronizado'}
              </span>
            </div>
            <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8] truncate">
              {userProfile?.email || 'Entre com e-mail para sincronizar em outros aparelhos'} · Limite padrão{' '}
              <span className="font-mono tabular-nums font-bold text-[#0E1A59] dark:text-[#60A5FA]">
                {userProfile?.percentualPadrao ?? 25}%
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenConfig}
          className="min-h-[40px] px-3.5 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Settings className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Configurar nome e sincronia</span>
        </button>
      </section>

      {/* Bento 1: Importação Rápida por Período (Checklist) + Busca Instantânea do Catálogo */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-7 bento-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0E1A59] dark:text-[#60A5FA]" aria-hidden="true" />
              <h2 className="text-base font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
                Importação Rápida por Período ({semestreConfig.id})
              </h2>
            </div>
            <span className="text-[11px] font-mono tabular-nums font-bold text-[#475569] dark:text-[#94A3B8]">
              {selectedChecklistIds.length} selecionada(s)
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PERIODOS.map((p) => {
              const st = getPeriodoStyle(p);
              const active = selectedPeriodoImport === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    touchedPeriodoRef.current = true;
                    setSelectedPeriodoImport(p);
                    setImportFeedback(null);
                  }}
                  className={`min-h-[36px] px-3 py-1 rounded-full text-[11px] font-extrabold border-[1.5px] transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#0E1A59] text-white border-[#0E1A59] dark:bg-[#2563EB] dark:border-[#2563EB]'
                      : `${st.badgeClass} hover:opacity-85`
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          {/* Checklist pré-selecionado */}
          <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1 border-t-[1.5px] border-[#CBD5E1] dark:border-[#24368A] pt-3">
            {catalogoFiltrado.map((cat) => {
              const jaNaGrade = materias.some(
                (m) => m.catalogoId === cat.id || m.nome === cat.nome
              );
              const isChecked = !jaNaGrade && Boolean(checkedIds[cat.id]);
              const st = getPeriodoStyle(cat.periodo);

              return (
                <div
                  key={cat.id}
                  className={`flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] border-l-4 ${st.leftBorderClass} px-3 py-2 text-xs`}
                >
                  <button
                    type="button"
                    disabled={jaNaGrade}
                    onClick={() =>
                      setCheckedIds((prev) => ({ ...prev, [cat.id]: !prev[cat.id] }))
                    }
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left disabled:opacity-60"
                  >
                    {jaNaGrade ? (
                      <CheckSquare className="w-4 h-4 text-[#15803D] dark:text-emerald-300 shrink-0" aria-hidden="true" />
                    ) : isChecked ? (
                      <CheckSquare className="w-4 h-4 text-[#EC1580] shrink-0" aria-hidden="true" />
                    ) : (
                      <Square className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] shrink-0" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p className="font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] truncate">
                        {cat.nome}
                      </p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums truncate">
                        {cat.horarios
                          .map((h) => `${DIA_SEMANA_LABELS[h.diaSemana].short} ${h.horarioInicio}–${h.horarioFim}`)
                          .join(' · ')}{' '}
                        · {cat.cargaHorariaTotal}h
                        {cat.divisaoDiferente ? ' · Dif/Dia' : ''}
                      </p>
                    </div>
                  </button>

                  <span
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold shrink-0 whitespace-nowrap ${
                      jaNaGrade
                        ? 'bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-500/20 dark:text-emerald-200'
                        : 'bg-[#E6E9F0] text-[#475569] dark:bg-[#0D1644] dark:text-[#A5B4FC]'
                    }`}
                  >
                    {jaNaGrade ? 'Na grade' : isChecked ? 'Selecionada' : 'Oculta'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              {catalogoFiltrado.length} disciplina(s) no {getPeriodoStyle(selectedPeriodoImport).label}
            </p>
            <button
              type="button"
              data-testid="btn-adicionar-minha-grade"
              disabled={importing || selectedChecklistIds.length === 0}
              onClick={handleImportPeriodoClick}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6] active:scale-95 transition-all whitespace-nowrap disabled:opacity-55"
            >
              {importing
                ? 'Adicionando...'
                : `Adicionar à Minha Grade (${selectedChecklistIds.length})`}
            </button>
          </div>

          {importFeedback && (
            <p className="text-xs font-bold text-[#15803D] dark:text-emerald-200 bg-[#DCFCE7] dark:bg-emerald-500/20 rounded-xl p-3">
              {importFeedback}
            </p>
          )}
        </section>

        {/* Busca Instantânea de Optativas e Matérias Avulsas (86 disciplinas oficiais) */}
        <section className="lg:col-span-5 bento-card p-5 sm:p-6 flex flex-col gap-3.5">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] flex items-center gap-2">
              <Search className="w-4 h-4 text-[#EC1580]" aria-hidden="true" />
              <span>Busca de Optativas &amp; Avulsas</span>
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Pesquise instantaneamente entre as {catalogo.length} disciplinas do catálogo 2026.2 e filtre por dia da semana.
            </p>
          </div>

          <div className="relative">
            <Search
              className="w-4 h-4 text-[#64748B] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              data-testid="catalog-search-input"
              aria-label="Buscar matéria ou optativa no catálogo"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ex.: Genética, Radiologia, Optativa..."
              className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] pl-9 pr-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
            />
          </div>

          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar busca por dia">
            <button
              type="button"
              onClick={() => setSearchDia('all')}
              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-extrabold ${
                searchDia === 'all'
                  ? 'bg-[#0E1A59] text-white dark:bg-[#2563EB]'
                  : 'bg-[#E6E9F0] dark:bg-[#142263] text-[#475569] dark:text-[#A5B4FC]'
              }`}
            >
              Todos os dias
            </button>
            {DIAS_OPCOES.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSearchDia(d)}
                className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-extrabold ${
                  searchDia === d
                    ? 'bg-[#0E1A59] text-white dark:bg-[#2563EB]'
                    : 'bg-[#E6E9F0] dark:bg-[#142263] text-[#475569] dark:text-[#A5B4FC]'
                }`}
              >
                {DIA_SEMANA_LABELS[d].short}
              </button>
            ))}
          </div>

          <div className="flex-1 max-h-64 overflow-y-auto space-y-1.5 pr-1 border-t border-[#CBD5E1] dark:border-[#24368A] pt-2.5">
            {searchResults.length === 0 ? (
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] py-4 text-center">
                Nenhuma disciplina encontrada com esse filtro.
              </p>
            ) : (
              searchResults.slice(0, 30).map((cat) => {
                const jaNaGrade = materias.some(
                  (m) => m.catalogoId === cat.id || m.nome === cat.nome
                );
                const st = getPeriodoStyle(cat.periodo);
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-[#142263] border border-[#CBD5E1] dark:border-[#24368A] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold ${st.badgeClass}`}>
                          {st.shortLabel}
                        </span>
                        <p className="font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] truncate">
                          {cat.nome}
                        </p>
                      </div>
                      <p className="text-[10px] font-mono tabular-nums text-[#475569] dark:text-[#94A3B8] truncate mt-0.5">
                        {cat.horarios
                          .map((h) => `${DIA_SEMANA_LABELS[h.diaSemana].short} ${h.horarioInicio}`)
                          .join(' · ')}{' '}
                        · {cat.cargaHorariaTotal}h
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={jaNaGrade || addingCatId === cat.id}
                      onClick={() => handleImportSingleCatalogo(cat)}
                      className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-extrabold shrink-0 whitespace-nowrap ${
                        jaNaGrade
                          ? 'bg-[#E6E9F0] dark:bg-[#0D1644] text-[#475569] dark:text-[#94A3B8]'
                          : 'bg-[#EC1580] text-white hover:bg-[#d11170]'
                      }`}
                    >
                      {jaNaGrade ? 'Na grade' : addingCatId === cat.id ? '...' : '+ Add'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Bento 2: + Adicionar Aula Individualmente (3 passos) */}
      <section className="bento-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
              Adicionar Aula Individualmente
            </h2>
            <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              Cadastre qualquer matéria extra ou monitoria manualmente em 3 passos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#14267D] dark:hover:bg-[#3B82F6] active:scale-95 transition-all whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{showAddForm ? 'Fechar formulário' : 'Adicionar Aula Individualmente'}</span>
          </button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleSubmitManual}
            className="space-y-5 pt-3 border-t-[1.5px] border-[#CBD5E1] dark:border-[#24368A]"
          >
            <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#E6E9F0] dark:bg-[#091036] border border-[#CBD5E1] dark:border-[#24368A]">
              {[1, 2, 3].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setStep(n as 1 | 2 | 3)}
                  className={`min-h-[38px] rounded-lg text-xs font-extrabold transition-colors ${
                    step === n
                      ? 'bg-white dark:bg-[#142263] text-[#0E1A59] dark:text-[#F8FAFC] shadow-sm'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  {n === 1 && '1. Identidade'}
                  {n === 2 && '2. Horários'}
                  {n === 3 && '3. Regra de Falta'}
                </button>
              ))}
            </div>

            {step === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-7 space-y-3">
                  <div>
                    <label
                      htmlFor="manual-nome"
                      className="block text-xs font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
                    >
                      Nome da matéria
                    </label>
                    <input
                      id="manual-nome"
                      type="text"
                      required
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      placeholder="Ex.: Farmacologia Clínica"
                      className="w-full min-h-[44px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3.5 text-sm font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="manual-periodo"
                      className="block text-xs font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
                    >
                      Período / Optativa
                    </label>
                    <select
                      id="manual-periodo"
                      value={periodo}
                      onChange={(e) => setPeriodo(e.target.value as PeriodoId)}
                      className="w-full min-h-[44px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3.5 text-sm font-bold text-[#0E1A59] dark:text-[#F8FAFC]"
                    >
                      {PERIODOS.map((p) => (
                        <option key={p} value={p}>
                          {getPeriodoStyle(p).label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Live card color preview */}
                <div
                  className={`md:col-span-5 rounded-2xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] border-l-4 ${previewStyle.leftBorderClass} p-4 space-y-2`}
                >
                  <span className="text-[11px] font-bold text-[#475569] dark:text-[#94A3B8]">
                    Prévia do card
                  </span>
                  <div>
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${previewStyle.badgeClass}`}
                    >
                      {previewStyle.label}
                    </span>
                  </div>
                  <p className="text-[15px] font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] line-clamp-2">
                    {nome.trim() || 'Nome da disciplina'}
                  </p>
                  {nome.trim() && (
                    <div className="pt-2 border-t border-[#CBD5E1] dark:border-[#24368A] space-y-0.5">
                      <p className="text-[11px] font-mono tabular-nums font-bold text-[#0E1A59] dark:text-[#60A5FA]">
                        Chave coletiva: {slugifyDisciplinaNome(nome)}
                      </p>
                      <p className="text-[10px] text-[#475569] dark:text-[#94A3B8]">
                        Alunos que digitarem o mesmo nome entram na contagem de inscritos e recebem avisos coletivos.
                      </p>
                    </div>
                  )}
                </div>

                <div className="md:col-span-12 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-[42px] px-5 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold"
                  >
                    Próximo: Horários
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                {horarios.map((h, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-2xl bg-[#E6E9F0]/50 dark:bg-[#142263] border border-[#CBD5E1] dark:border-[#24368A] p-3 items-end"
                  >
                    <div>
                      <label className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1">
                        Dia
                      </label>
                      <select
                        value={h.diaSemana}
                        onChange={(e) => {
                          const val = Number(e.target.value) as DiaSemana;
                          setHorarios((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, diaSemana: val } : item))
                          );
                        }}
                        className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2.5 text-xs font-bold text-[#0E1A59] dark:text-[#F8FAFC]"
                      >
                        {DIAS_OPCOES.map((d) => (
                          <option key={d} value={d}>
                            {DIA_SEMANA_LABELS[d].full}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1">
                        Início
                      </label>
                      <input
                        type="time"
                        value={h.horarioInicio}
                        onChange={(e) =>
                          setHorarios((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, horarioInicio: e.target.value } : item
                            )
                          )
                        }
                        className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2.5 text-xs font-mono text-[#0E1A59] dark:text-[#F8FAFC]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1">
                        Fim
                      </label>
                      <input
                        type="time"
                        value={h.horarioFim}
                        onChange={(e) =>
                          setHorarios((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, horarioFim: e.target.value } : item
                            )
                          )
                        }
                        className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2.5 text-xs font-mono text-[#0E1A59] dark:text-[#F8FAFC]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1">
                        Carga (h)
                      </label>
                      <input
                        type="number"
                        min={0.5}
                        max={12}
                        step={0.5}
                        value={h.horas}
                        onChange={(e) =>
                          setHorarios((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, horas: Number(e.target.value) } : item
                            )
                          )
                        }
                        className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2.5 text-xs font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]"
                      />
                    </div>
                    <div>
                      {horarios.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setHorarios((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remover horário"
                          className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] bg-white dark:bg-[#0D1644] text-xs text-[#EC1580] font-extrabold"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={handleAddHorarioRow}
                    className="min-h-[40px] px-3.5 rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]"
                  >
                    + Outro dia da semana
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="min-h-[42px] px-5 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold"
                  >
                    Próximo: Regra de Falta
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'horas_totais' as RegraModo,
                      title: 'Modo 1 — Horas Totais',
                      desc: 'Define CH total e % limite. Desconta as horas exatas da aula perdida.',
                    },
                    {
                      id: 'diferente_por_dia' as RegraModo,
                      title: 'Modo 2 — Diferente por Dia',
                      desc: 'Cargas diferentes por dia da semana, com opção de cota unificada ou isolada.',
                    },
                    {
                      id: 'por_encontros' as RegraModo,
                      title: 'Modo 3 — % de Encontros',
                      desc: 'Calcula pelo nº de dias de aula no semestre, ignorando horas.',
                    },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setRegraModo(m.id)}
                      className={`rounded-2xl border-[1.5px] p-4 text-left transition-all ${
                        regraModo === m.id
                          ? 'border-[#0E1A59] dark:border-[#60A5FA] bg-[#E6E9F0]/60 dark:bg-[#142263]'
                          : 'border-[#CBD5E1] dark:border-[#24368A] bg-white dark:bg-[#0D1644]'
                      }`}
                    >
                      <p className="text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
                        {m.title}
                      </p>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-1 leading-relaxed">
                        {m.desc}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {regraModo === 'por_encontros' ? (
                    <div>
                      <label
                        htmlFor="manual-enc"
                        className="block text-xs font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
                      >
                        Total de encontros no semestre
                      </label>
                      <input
                        id="manual-enc"
                        type="number"
                        min={1}
                        max={400}
                        value={encontrosTotais}
                        onChange={(e) => setEncontrosTotais(Number(e.target.value))}
                        className="w-full min-h-[44px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3.5 text-sm font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]"
                      />
                    </div>
                  ) : (
                    <div>
                      <label
                        htmlFor="manual-ch"
                        className="block text-xs font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
                      >
                        Carga horária total (h)
                      </label>
                      <input
                        id="manual-ch"
                        type="number"
                        min={1}
                        max={1000}
                        value={cargaTotal}
                        onChange={(e) => setCargaTotal(Number(e.target.value))}
                        className="w-full min-h-[44px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3.5 text-sm font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="manual-pct"
                      className="block text-xs font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
                    >
                      Percentual limite de faltas (%)
                    </label>
                    <input
                      id="manual-pct"
                      type="number"
                      min={1}
                      max={99}
                      value={pctLimite}
                      onChange={(e) => {
                        touchedPctRef.current = true;
                        setPctLimite(Number(e.target.value));
                      }}
                      className="w-full min-h-[44px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3.5 text-sm font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]"
                    />
                  </div>
                </div>

                {regraModo === 'diferente_por_dia' && (
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={cotaIsoladaPorDia}
                      onChange={(e) => setCotaIsoladaPorDia(e.target.checked)}
                    />
                    <span>
                      Cota isolada por dia/modalidade (ex.: reprovar separado na prática e na teoria)
                    </span>
                  </label>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingMateria || !nome.trim()}
                    className="min-h-[44px] px-6 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6] disabled:opacity-60"
                  >
                    {savingMateria ? 'Salvando...' : 'Salvar disciplina na grade'}
                  </button>
                </div>
              </div>
            )}
          </form>
        )}
      </section>

      {/* Bento 3: Disciplinas Atuais da Grade */}
      {materias.length > 0 && (
        <section className="bento-card p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
            Suas disciplinas cadastradas ({materias.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {materias.map((m) => {
              const st = getPeriodoStyle(m.periodo);
              const inscritos = getEnrolledCountForMateria(m, comunidadeMap);
              const key = resolveDisciplinaKey(m);
              return (
                <div
                  key={m.id}
                  className={`rounded-2xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] border-l-4 ${st.leftBorderClass} p-3.5 flex items-center justify-between gap-2`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap ${st.badgeClass}`}
                      >
                        {st.shortLabel}
                      </span>
                      <p className="text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] truncate">
                        {m.nome}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
                      <span>
                        {m.cargaHorariaTotal}h · {m.regraModo}
                      </span>
                      {inscritos > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#0E1A59] dark:text-[#60A5FA] font-bold">
                          <Users className="w-3 h-3" aria-hidden="true" />
                          {inscritos}
                        </span>
                      )}
                      {!m.catalogoId && (
                        <span className="px-1.5 py-0.5 rounded bg-[#E6E9F0] dark:bg-[#0D1644] text-[#0E1A59] dark:text-[#A5B4FC] text-[10px]">
                          {key}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onSelectMateria && (
                      <button
                        type="button"
                        onClick={() => onSelectMateria(m.id)}
                        aria-label={`Editar ${m.nome}`}
                        className="min-h-[38px] min-w-[38px] rounded-xl bg-white dark:bg-[#0D1644] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] flex items-center justify-center text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#0E1A59] dark:hover:border-[#60A5FA]"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteMateria(m.id)}
                      aria-label={`Remover ${m.nome}`}
                      className="min-h-[38px] min-w-[38px] rounded-xl bg-white dark:bg-[#0D1644] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] flex items-center justify-center text-[#475569] dark:text-[#94A3B8] hover:text-[#EC1580] hover:border-[#EC1580]/50"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bento 4: Área Admin Lazy (Exclusivo mat.ben.henrique@gmail.com) */}
      {isAdmin && (
        <Suspense
          fallback={
            <div className="bento-card p-6 text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              Carregando painel administrativo...
            </div>
          }
        >
          <AdminCatalogPanel
            semestreConfig={semestreConfig}
            catalogo={catalogo}
            onUpdateSemestreConfig={onUpdateSemestreConfig}
            onPublishCatalogUpdate={onPublishCatalogUpdate}
          />
        </Suspense>
      )}
    </div>
  );
};
