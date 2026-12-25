import React from 'react';
import { BookmarkPlus, ThumbsUp, Trash2 } from 'lucide-react';
import { UserEvento, UserEventoTipo, UserFalta } from '../../types/domain';
import { getDayAttendanceOptions } from '../../utils/attendance';
import { CalendarDayItem, getCalendarBadgeMeta } from '../../utils/calendar';
import { AcaoAdicionarEvento, AcaoRegistrarFalta } from '../tabActions';
import { renderBadgeIcon } from './badgeIcon';

interface ItemAgendaProps {
  item: CalendarDayItem;
  data: string;
  faltas: UserFalta[];
  eventos: UserEvento[];
  currentUserUid: string;
  isAdmin: boolean;
  onAddEvento: AcaoAdicionarEvento;
  onDeleteEvento: (eventoId: string) => Promise<void>;
  onConfirmAviso: (avisoId: string) => Promise<void>;
  onDeleteAviso: (avisoId: string) => Promise<void>;
  onRecordFalta: AcaoRegistrarFalta;
}

/** Evento pessoal, feriado ou aviso coletivo do dia. */
export const ItemAgenda: React.FC<ItemAgendaProps> = ({
  item,
  data,
  faltas,
  eventos,
  currentUserUid,
  isAdmin,
  onAddEvento,
  onDeleteEvento,
  onConfirmAviso,
  onDeleteAviso,
  onRecordFalta,
}) => {
  const meta = getCalendarBadgeMeta(item.badgeType);
  const canDeleteEvento = item.kind === 'evento' && item.evento;
  const canManageAviso = item.kind === 'aviso' && item.aviso;
  const alreadyAppliedSemAula =
    item.badgeType === 'sem_aula' &&
    item.materia &&
    faltas.some(
      (f) =>
        f.materiaId === item.materia!.id &&
        f.data === data &&
        f.tipo === 'sem_aula'
    );

  const handleApplySemAulaFromItem = async () => {
    if (!item.materia) return;
    const summary = getDayAttendanceOptions(item.materia, data);
    await onRecordFalta({
      materiaId: item.materia.id,
      data,
      diaSemana: summary.diaSemana,
      horas: summary.totalHorasDia,
      tipo: 'sem_aula',
      tipoFalta: 'dia_completo',
      horasAbatidas: summary.totalHorasDia,
    });
  };

  return (
    <div
      className="rounded-2xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] p-3.5 space-y-2"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${meta.badgeClass}`}
            >
              {renderBadgeIcon(item.badgeType, 'w-3 h-3')}
              <span>{meta.label}</span>
            </span>
            {item.isCollective && (
              <span className="px-2 py-0.5 rounded-full bg-[#E6E9F0] dark:bg-[#0D1644] text-[#0E1A59] dark:text-[#A5B4FC] text-[10px] font-extrabold whitespace-nowrap">
                Turma
              </span>
            )}
            {item.grupo && (
              <span className="px-2 py-0.5 rounded-full bg-[#EDE9FE] dark:bg-violet-500/20 text-[#6D28D9] dark:text-violet-200 text-[10px] font-extrabold whitespace-nowrap">
                {item.grupo}
              </span>
            )}
          </div>

          <h3 className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] leading-snug">
            {item.title}
          </h3>
          {item.subtitle && (
            <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8] leading-snug">
              {item.subtitle}
            </p>
          )}
        </div>

        {canDeleteEvento && (
          <button
            type="button"
            onClick={() => onDeleteEvento(item.evento!.id)}
            aria-label={`Remover ${item.title}`}
            className="min-h-[34px] min-w-[34px] rounded-lg border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#475569] dark:text-[#94A3B8] hover:text-[#EC1580] flex items-center justify-center shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {canManageAviso && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
            Enviado por {item.aviso!.autorNome}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(item.aviso!.tipo === 'prova' ||
              item.aviso!.tipo === 'teste' ||
              item.aviso!.tipo === 'trabalho' ||
              item.aviso!.tipo === 'trabalho_grupo' ||
              item.aviso!.tipo === 'seminario' ||
              item.aviso!.tipo === 'apresentacao') &&
              !eventos.some(
                (e) =>
                  e.data === data &&
                  e.tipo === item.aviso!.tipo &&
                  e.disciplinaKey === item.aviso!.disciplinaKey
              ) && (
                <button
                  type="button"
                  onClick={() =>
                    onAddEvento({
                      materia: item.materia,
                      disciplinaNome: item.aviso!.disciplinaNome,
                      data,
                      tipo: item.aviso!.tipo as UserEventoTipo,
                      titulo: item.aviso!.mensagem.slice(0, 120),
                    })
                  }
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#E0E7FF] dark:bg-[#1E2E78] text-[#0E1A59] dark:text-[#A5B4FC] text-[11px] font-extrabold inline-flex items-center gap-1 hover:bg-[#c7d2fe] transition-colors whitespace-nowrap"
                >
                  <BookmarkPlus className="w-3 h-3" aria-hidden="true" />
                  <span>Salvar na agenda</span>
                </button>
              )}
            {item.badgeType === 'sem_aula' && item.materia && !alreadyAppliedSemAula && (
              <button
                type="button"
                onClick={() => handleApplySemAulaFromItem()}
                className="min-h-[34px] px-2.5 rounded-lg bg-[#DCFCE7] dark:bg-emerald-500/20 text-[#15803D] dark:text-emerald-200 text-[11px] font-extrabold hover:bg-[#bbf7d0] transition-colors whitespace-nowrap"
              >
                Aplicar Sem Aula
              </button>
            )}
            <button
              type="button"
              disabled={Boolean(item.aviso!.confirmadoPorMim)}
              onClick={() => onConfirmAviso(item.aviso!.id)}
              className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 ${
                item.aviso!.confirmadoPorMim
                  ? 'bg-[#E6E9F0] dark:bg-[#0D1644] text-[#0E1A59] dark:text-[#A5B4FC] border border-[#CBD5E1] dark:border-[#24368A]'
                  : 'bg-white dark:bg-[#0D1644] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#0E1A59] dark:text-[#F8FAFC]'
              }`}
            >
              <ThumbsUp className="w-3 h-3" aria-hidden="true" />
              <span className="font-mono tabular-nums">{item.aviso!.confirmacoes}</span>
            </button>
            {(item.aviso!.autorUid === currentUserUid || isAdmin) && (
              <button
                type="button"
                onClick={() => onDeleteAviso(item.aviso!.id)}
                aria-label="Remover aviso coletivo"
                className="min-h-[34px] min-w-[34px] rounded-lg border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#475569] dark:text-[#94A3B8] hover:text-[#EC1580] flex items-center justify-center"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
