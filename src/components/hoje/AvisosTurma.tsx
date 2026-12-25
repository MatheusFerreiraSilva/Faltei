import React, { useState } from 'react';
import { Megaphone, Plus, Settings, ThumbsUp, Trash2 } from 'lucide-react';
import {
  AvisoColetivo,
  AvisoColetivoTipo,
  DisciplinaComunidade,
  UserFalta,
  UserMateria,
} from '../../types/domain';
import { formatDatePtBr, getDayAttendanceOptions } from '../../utils/attendance';
import { getEnrolledCountForMateria, resolveDisciplinaKey } from '../../utils/disciplinaKey';
import { useFollowToday } from '../../hooks/useTodayStr';
import { AcaoPublicarAviso, AcaoRegistrarFalta } from '../tabActions';
import { getCalendarBadgeMeta } from '../../utils/calendar';

interface AvisosTurmaProps {
  todayStr: string;
  materias: UserMateria[];
  faltas: UserFalta[];
  avisosColetivos: AvisoColetivo[];
  comunidadeMap: Record<string, DisciplinaComunidade>;
  currentUserUid: string;
  userDisplayName?: string;
  isAdmin: boolean;
  onRecordFalta: AcaoRegistrarFalta;
  onPublishAviso: AcaoPublicarAviso;
  onConfirmAviso: (avisoId: string) => Promise<void>;
  onDeleteAviso: (avisoId: string) => Promise<void>;
  onOpenCalendarioDate: (isoDate: string) => void;
  onOpenConfig: () => void;
}

/** Avisos coletivos da turma e formulário de publicação. */
export const AvisosTurma: React.FC<AvisosTurmaProps> = ({
  todayStr,
  materias,
  faltas,
  avisosColetivos,
  comunidadeMap,
  currentUserUid,
  userDisplayName,
  isAdmin,
  onRecordFalta,
  onPublishAviso,
  onConfirmAviso,
  onDeleteAviso,
  onOpenCalendarioDate,
  onOpenConfig,
}) => {
  const [showAvisoForm, setShowAvisoForm] = useState(false);
  const [avisoMateriaId, setAvisoMateriaId] = useState<string>('');
  const [avisoTipo, setAvisoTipo] = useState<AvisoColetivoTipo>('sem_aula');
  const [avisoData, setAvisoData] = useState<string>(todayStr);
  const [avisoMsg, setAvisoMsg] = useState<string>('');
  const [publishingAviso, setPublishingAviso] = useState(false);
  useFollowToday(todayStr, setAvisoData);

  const handleAvisoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const mat = materias.find((m) => m.id === avisoMateriaId) || materias[0];
    if (!mat || avisoMsg.trim().length < 2) return;
    setPublishingAviso(true);
    try {
      await onPublishAviso({
        materia: mat,
        data: avisoData || todayStr,
        tipo: avisoTipo,
        mensagem: avisoMsg.trim(),
      });
      setAvisoMsg('');
      setShowAvisoForm(false);
    } finally {
      setPublishingAviso(false);
    }
  };

  const handleApplySemAulaFromAviso = async (aviso: AvisoColetivo) => {
    const mat = materias.find((m) => resolveDisciplinaKey(m) === aviso.disciplinaKey);
    if (!mat) return;
    const summary = getDayAttendanceOptions(mat, aviso.data);
    await onRecordFalta({
      materiaId: mat.id,
      data: aviso.data,
      diaSemana: summary.diaSemana,
      horas: summary.totalHorasDia,
      tipo: 'sem_aula',
      tipoFalta: 'dia_completo',
      horasAbatidas: summary.totalHorasDia,
    });
  };

  return (
    <section
      className="bento-card p-5 sm:p-6 space-y-4"
      aria-labelledby="avisos-coletivos-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-[#EC1580]" aria-hidden="true" />
          <div>
            <h2
              id="avisos-coletivos-heading"
              className="text-sm sm:text-base font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]"
            >
              Avisos coletivos da turma
            </h2>
            <p className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              Sincronizados por disciplina do catálogo ou chave normalizada manual
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!avisoMateriaId && materias[0]) {
              setAvisoMateriaId(materias[0].id);
            }
            setShowAvisoForm((v) => !v);
          }}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 hover:bg-[#14267D] dark:hover:bg-[#3B82F6] transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showAvisoForm ? 'Fechar aviso' : 'Publicar aviso coletivo'}</span>
        </button>
      </div>

      {showAvisoForm && (
        <form
          onSubmit={handleAvisoSubmit}
          className="rounded-2xl bg-[#E6E9F0]/60 dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#475569] dark:text-[#94A3B8]">
            <span>
              Publicando como{' '}
              <strong className="text-[#0E1A59] dark:text-[#F8FAFC] font-extrabold">
                {userDisplayName || 'Estudante'}
              </strong>
            </span>
            <button
              type="button"
              onClick={onOpenConfig}
              className="inline-flex items-center gap-1 text-[#0E1A59] dark:text-[#60A5FA] hover:text-[#EC1580] dark:hover:text-[#FF70B8] font-extrabold"
            >
              <Settings className="w-3 h-3" aria-hidden="true" />
              <span>Alterar meu nome</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label
                htmlFor="aviso-materia"
                className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
              >
                Disciplina
              </label>
              <select
                id="aviso-materia"
                value={avisoMateriaId || materias[0]?.id || ''}
                onChange={(e) => setAvisoMateriaId(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2.5 text-xs font-bold text-[#0E1A59] dark:text-[#F8FAFC]"
              >
                {materias.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                    {!m.catalogoId ? ` [${resolveDisciplinaKey(m)}]` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="aviso-tipo"
                className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
              >
                Tipo do aviso
              </label>
              <select
                id="aviso-tipo"
                value={avisoTipo}
                onChange={(e) => setAvisoTipo(e.target.value as AvisoColetivoTipo)}
                className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2.5 text-xs font-bold text-[#0E1A59] dark:text-[#F8FAFC]"
              >
                <option value="sem_aula">Sem aula / Cancelada</option>
                <option value="mudanca_sala">Mudança de sala / horário</option>
                <option value="aviso">Aviso geral da turma</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="aviso-data"
                className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
              >
                Data referente
              </label>
              <input
                id="aviso-data"
                type="date"
                value={avisoData}
                onChange={(e) => setAvisoData(e.target.value)}
                className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2.5 text-xs font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              required
              minLength={2}
              maxLength={240}
              aria-label="Mensagem do aviso coletivo"
              value={avisoMsg}
              onChange={(e) => setAvisoMsg(e.target.value)}
              placeholder="Ex.: Professor avisou no grupo que não haverá aula hoje."
              className="flex-1 min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
            />
            <button
              type="submit"
              disabled={publishingAviso || avisoMsg.trim().length < 2}
              className="min-h-[42px] px-4 rounded-xl bg-[#EC1580] text-white text-xs font-extrabold hover:bg-[#d11170] disabled:opacity-60 whitespace-nowrap"
            >
              {publishingAviso ? 'Enviando...' : 'Enviar para turma'}
            </button>
          </div>
        </form>
      )}

      {avisosColetivos.length === 0 ? (
        <p className="text-xs text-[#475569] dark:text-[#94A3B8] bg-[#E6E9F0]/40 dark:bg-[#091036]/70 border border-[#CBD5E1] dark:border-[#24368A] rounded-2xl p-4">
          Nenhum aviso coletivo ativo para suas disciplinas no momento. Quando alguém da mesma
          matéria registrar cancelamento ou comunicado, ele aparece aqui.
        </p>
      ) : (
        <div className="space-y-2.5">
          {avisosColetivos.map((aviso) => {
            const matchedMat = materias.find(
              (m) => resolveDisciplinaKey(m) === aviso.disciplinaKey
            );
            const inscritos = matchedMat
              ? getEnrolledCountForMateria(matchedMat, comunidadeMap)
              : comunidadeMap[aviso.disciplinaKey]?.inscritosCount || 0;
            const alreadyAppliedSemAula =
              aviso.tipo === 'sem_aula' &&
              Boolean(
                matchedMat &&
                  faltas.some(
                    (f) =>
                      f.materiaId === matchedMat.id &&
                      f.data === aviso.data &&
                      f.tipo === 'sem_aula'
                  )
              );

            const badgeMeta = getCalendarBadgeMeta(aviso.tipo);
            return (
              <div
                key={aviso.id}
                className="rounded-2xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] p-3.5 sm:p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${badgeMeta.badgeClass}`}
                    >
                      {badgeMeta.label}
                    </span>
                    {aviso.isOficial && (
                      <span className="px-2 py-0.5 rounded-full bg-[#0E1A59] dark:bg-[#2563EB] text-white text-[10px] font-extrabold">
                        Oficial
                      </span>
                    )}
                    <span className="text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
                      {aviso.disciplinaNome}
                    </span>
                    {inscritos > 0 && (
                      <span className="text-[10px] font-mono tabular-nums font-bold text-[#475569] dark:text-[#A5B4FC]">
                        · {inscritos} {inscritos === 1 ? 'inscrito' : 'inscritos'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenCalendarioDate(aviso.data)}
                    className="text-[11px] font-mono tabular-nums font-bold text-[#0E1A59] dark:text-[#60A5FA] hover:text-[#EC1580] dark:hover:text-[#FF70B8] underline decoration-[#CBD5E1] dark:decoration-[#24368A] underline-offset-2"
                  >
                    {formatDatePtBr(aviso.data)}
                  </button>
                </div>

                <p className="text-xs sm:text-sm font-semibold text-[#0E1A59] dark:text-[#F8FAFC] leading-snug">
                  {aviso.mensagem}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#475569] dark:text-[#94A3B8] font-semibold">
                    Enviado por {aviso.autorNome}
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {aviso.tipo === 'sem_aula' && matchedMat && !alreadyAppliedSemAula && (
                      <button
                        type="button"
                        onClick={() => handleApplySemAulaFromAviso(aviso)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#DCFCE7] dark:bg-emerald-500/20 text-[#15803D] dark:text-emerald-300 border border-transparent dark:border-emerald-400/50 text-[11px] font-extrabold hover:bg-[#bbf7d0] dark:hover:bg-emerald-500/30 transition-colors whitespace-nowrap"
                      >
                        Aplicar Sem Aula
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={Boolean(aviso.confirmadoPorMim)}
                      onClick={() => onConfirmAviso(aviso.id)}
                      className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                        aviso.confirmadoPorMim
                          ? 'bg-[#E6E9F0] dark:bg-[#091036] text-[#0E1A59] dark:text-[#A5B4FC] border border-[#CBD5E1] dark:border-[#24368A]'
                          : 'bg-white dark:bg-[#0D1644] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#0E1A59] dark:hover:border-[#3B52B8]'
                      }`}
                    >
                      <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                      <span className="font-mono tabular-nums">{aviso.confirmacoes}</span>
                    </button>
                    {(aviso.autorUid === currentUserUid || isAdmin) && (
                      <button
                        type="button"
                        onClick={() => onDeleteAviso(aviso.id)}
                        aria-label="Remover aviso coletivo"
                        className="min-h-[34px] min-w-[34px] rounded-lg border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#475569] dark:text-[#A5B4FC] hover:text-[#EC1580] dark:hover:text-[#FF70B8] flex items-center justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
