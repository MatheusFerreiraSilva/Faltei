import React from 'react';
import { CheckCircle2, Undo2 } from 'lucide-react';
import {
  AvisoColetivo,
  DisciplinaComunidade,
  HorarioAula,
  SemAulaConsenso,
  UserMateria,
} from '../../types/domain';
import {
  formatNumberClean,
  getEffectiveFaltaHoras,
  getPeriodoStyle,
} from '../../utils/attendance';
import { CalendarDayItem, getCalendarBadgeMeta } from '../../utils/calendar';
import {
  getClassSemAulaConsensus,
  getEnrolledCountForMateria,
  resolveDisciplinaKey,
} from '../../utils/disciplinaKey';
import { SmartFaltaSelector } from '../SmartFaltaSelector';
import { AcaoRegistrarFalta } from '../tabActions';
import { renderBadgeIcon } from './badgeIcon';

interface ItemAulaProps {
  item: CalendarDayItem;
  materia: UserMateria;
  horario: HorarioAula;
  data: string;
  semestreId: string;
  comunidadeMap: Record<string, DisciplinaComunidade>;
  semAulaConsensoMap: Record<string, SemAulaConsenso>;
  avisosColetivos: AvisoColetivo[];
  currentUserUid: string;
  onRecordFalta: AcaoRegistrarFalta;
  onDeleteFalta: (faltaId: string) => Promise<void>;
}

/** Aula prevista no dia, com consenso da turma e registro de falta. */
export const ItemAula: React.FC<ItemAulaProps> = ({
  item,
  materia,
  horario,
  data,
  semestreId,
  comunidadeMap,
  semAulaConsensoMap,
  avisosColetivos,
  currentUserUid,
  onRecordFalta,
  onDeleteFalta,
}) => {
  const meta = getCalendarBadgeMeta(item.badgeType);
  const pStyle = item.periodo ? getPeriodoStyle(item.periodo) : null;
  const inscritos = getEnrolledCountForMateria(materia, comunidadeMap);
  const falta = item.falta;
  const consensus = getClassSemAulaConsensus({
    semestreId: materia.semestreId || semestreId,
    disciplinaKey: resolveDisciplinaKey(materia),
    data,
    consensoMap: semAulaConsensoMap,
    avisosColetivos,
    currentUserUid,
  });

  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] ${
        pStyle ? `border-l-4 ${pStyle.leftBorderClass}` : ''
      } p-3.5 space-y-2.5`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${meta.badgeClass}`}
            >
              {renderBadgeIcon(item.badgeType, 'w-3 h-3')}
              <span>{meta.label}</span>
            </span>
            {pStyle && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap ${pStyle.badgeClass}`}
              >
                {pStyle.shortLabel}
              </span>
            )}
            {inscritos > 0 && (
              <span className="text-[10px] font-mono tabular-nums font-bold text-[#475569] dark:text-[#A5B4FC]">
                · {inscritos} inscritos
              </span>
            )}
          </div>
          <h3 className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] leading-snug">
            {item.title}
          </h3>
          {item.subtitle && (
            <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8] font-mono tabular-nums">
              {item.subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Inline crowd Sem Aula prompt BEFORE marking Faltei / Programar / Sem Aula */}
      {!falta && consensus.count > 0 && (
        <div
          data-testid={`cal-consensus-${materia.id}`}
          className="rounded-xl bg-[#DCFCE7]/85 dark:bg-emerald-500/15 border border-[#86EFAC] dark:border-emerald-400/50 p-2.5 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-extrabold text-[#15803D] dark:text-emerald-200 leading-snug">
              {consensus.count}{' '}
              {consensus.count === 1
                ? 'pessoa falou que não teve aula'
                : 'pessoas falaram que não teve aula'}
              {consensus.autorHint ? ` · ${consensus.autorHint}` : ''}
            </p>
            <p className="text-[11px] font-semibold text-[#166534] dark:text-emerald-300">
              Quer marcar Sem Aula também para poupar cliques?
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onRecordFalta({
                materiaId: materia.id,
                data,
                diaSemana: horario.diaSemana,
                horas: horario.horas,
                tipo: 'sem_aula',
              })
            }
            className="min-h-[34px] px-3 rounded-lg bg-[#15803D] text-white text-[11px] font-extrabold hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
          >
            Sim, marcar Sem Aula
          </button>
        </div>
      )}

      {/* Quick Attendance Actions on the clicked date */}
      {falta ? (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-300" aria-hidden="true" />
            <span>
              {falta.tipo === 'sem_aula'
                ? 'Marcado como Sem Aula (cota preservada)'
                : falta.tipo === 'programada'
                ? `Falta programada (−${formatNumberClean(getEffectiveFaltaHoras(falta))}h)`
                : `Falta registrada (−${formatNumberClean(getEffectiveFaltaHoras(falta))}h)`}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onDeleteFalta(falta.id)}
            className="min-h-[34px] px-2.5 rounded-lg bg-[#E6E9F0] dark:bg-[#0D1644] text-[#0E1A59] dark:text-[#F8FAFC] border border-transparent dark:border-[#24368A] text-[11px] font-extrabold inline-flex items-center gap-1 hover:bg-[#CBD5E1] transition-colors"
          >
            <Undo2 className="w-3 h-3" aria-hidden="true" />
            <span>Desfazer</span>
          </button>
        </div>
      ) : (
        <SmartFaltaSelector
          materia={materia}
          isoDate={data}
          defaultBlocoId={item.bloco?.id}
          compact
          onSubmit={onRecordFalta}
        />
      )}
    </div>
  );
};
