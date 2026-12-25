import React from 'react';
import { Plus, X } from 'lucide-react';
import {
  AvisoColetivo,
  DisciplinaComunidade,
  SemAulaConsenso,
  SemestreConfig,
  UserEvento,
  UserEventoTipo,
  UserFalta,
  UserMateria,
} from '../../types/domain';
import { formatDatePtBr, parseIsoUtc } from '../../utils/attendance';
import { buildCalendarMonthCells } from '../../utils/calendar';
import { AcaoAdicionarEvento, AcaoRegistrarFalta } from '../tabActions';
import { EventoForm } from './EventoForm';
import { ItemAgenda } from './ItemAgenda';
import { ItemAula } from './ItemAula';
import { EventoFormState } from './useEventoForm';

const FULL_WEEKDAYS_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

interface DiaSelecionadoProps {
  sectionRef: React.Ref<HTMLElement>;
  todayStr: string;
  selectedDate: string;
  selectedCell: ReturnType<typeof buildCalendarMonthCells>[number] | undefined;
  form: EventoFormState;
  semestreConfig: SemestreConfig;
  materias: UserMateria[];
  faltas: UserFalta[];
  eventos: UserEvento[];
  comunidadeMap: Record<string, DisciplinaComunidade>;
  semAulaConsensoMap: Record<string, SemAulaConsenso>;
  avisosColetivos: AvisoColetivo[];
  currentUserUid: string;
  isAdmin: boolean;
  onNewEvento: (presetTipo?: UserEventoTipo) => void;
  onAddEvento: AcaoAdicionarEvento;
  onDeleteEvento: (eventoId: string) => Promise<void>;
  onConfirmAviso: (avisoId: string) => Promise<void>;
  onDeleteAviso: (avisoId: string) => Promise<void>;
  onRecordFalta: AcaoRegistrarFalta;
  onDeleteFalta: (faltaId: string) => Promise<void>;
  onOpenGrade: () => void;
}

/** Painel do dia escolhido: itens e novo evento. */
export const DiaSelecionado: React.FC<DiaSelecionadoProps> = ({
  sectionRef,
  todayStr,
  selectedDate,
  selectedCell,
  form,
  semestreConfig,
  materias,
  faltas,
  eventos,
  comunidadeMap,
  semAulaConsensoMap,
  avisosColetivos,
  currentUserUid,
  isAdmin,
  onNewEvento,
  onAddEvento,
  onDeleteEvento,
  onConfirmAviso,
  onDeleteAviso,
  onRecordFalta,
  onDeleteFalta,
  onOpenGrade,
}) => {
  const { showCreateForm } = form;
  const selectedWeekdayName = FULL_WEEKDAYS_PT[parseIsoUtc(selectedDate).getUTCDay()] || '';

  return (
    <section
      ref={sectionRef}
      className="bento-card p-4 sm:p-5 space-y-4 lg:sticky lg:top-20"
      aria-labelledby="dia-selecionado-heading"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-extrabold text-[#EC1580] dark:text-[#FF4DA6]">
            {selectedDate === todayStr ? 'Hoje no calendário' : 'Dia selecionado'}
          </p>
          <h2
            id="dia-selecionado-heading"
            className="text-base sm:text-lg font-black text-[#0E1A59] dark:text-[#F8FAFC] leading-tight"
          >
            {selectedWeekdayName} · {formatDatePtBr(selectedDate)}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => (showCreateForm ? form.setShowCreateForm(false) : onNewEvento())}
          className="min-h-[38px] px-3 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          {showCreateForm ? (
            <>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Fechar</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Adicionar</span>
            </>
          )}
        </button>
      </div>

      {showCreateForm && <EventoForm data={selectedDate} materias={materias} form={form} />}

      {/* Selected Day Items List */}
      {!selectedCell || selectedCell.items.length === 0 ? (
        <div className="rounded-2xl bg-[#E6E9F0]/55 dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] p-5 text-center space-y-3">
          <p className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
            Dia livre por enquanto!
          </p>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            {materias.length === 0
              ? 'Importe sua grade para visualizar suas aulas automaticamente no calendário.'
              : 'Nenhuma aula, prova, trabalho ou cancelamento encontrado nesta data.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {materias.length === 0 ? (
              <button
                type="button"
                onClick={onOpenGrade}
                className="min-h-[40px] px-4 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold hover:bg-[#14267D]"
              >
                Carregar minha grade
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNewEvento('prova')}
                className="min-h-[40px] px-4 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold hover:bg-[#14267D]"
              >
                Agendar prova ou trabalho
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5" data-testid="calendar-day-details">
          {selectedCell.items.map((item) =>
            item.kind === 'class' && item.materia && item.horario ? (
              <ItemAula
                key={item.id}
                item={item}
                materia={item.materia}
                horario={item.horario}
                data={selectedDate}
                semestreId={semestreConfig.id}
                comunidadeMap={comunidadeMap}
                semAulaConsensoMap={semAulaConsensoMap}
                avisosColetivos={avisosColetivos}
                currentUserUid={currentUserUid}
                onRecordFalta={onRecordFalta}
                onDeleteFalta={onDeleteFalta}
              />
            ) : (
              <ItemAgenda
                key={item.id}
                item={item}
                data={selectedDate}
                faltas={faltas}
                eventos={eventos}
                currentUserUid={currentUserUid}
                isAdmin={isAdmin}
                onAddEvento={onAddEvento}
                onDeleteEvento={onDeleteEvento}
                onConfirmAviso={onConfirmAviso}
                onDeleteAviso={onDeleteAviso}
                onRecordFalta={onRecordFalta}
              />
            )
          )}
        </div>
      )}
    </section>
  );
};
