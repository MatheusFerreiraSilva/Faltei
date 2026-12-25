import React from 'react';
import { CalendarX2, Sparkles } from 'lucide-react';
import {
  AvisoColetivo,
  DiaSemana,
  DisciplinaComunidade,
  SemAulaConsenso,
  SemestreConfig,
} from '../../types/domain';
import { DIA_SEMANA_LABELS, formatDatePtBr, getDiaSemanaFromIso } from '../../utils/attendance';
import { DiaSemAula, ProximaAula } from '../../utils/semestre';
import { AcaoPublicarAviso, AcaoRegistrarFalta } from '../tabActions';
import { AulaCard, AulaDoDia } from './AulaCard';

interface AulasDoDiaProps {
  todayStr: string;
  selectedDayStr: string;
  diaLivre: DiaSemAula | null;
  proxima: ProximaAula | null;
  aulasDoDia: AulaDoDia[];
  semestreConfig: SemestreConfig;
  comunidadeMap: Record<string, DisciplinaComunidade>;
  semAulaConsensoMap: Record<string, SemAulaConsenso>;
  avisosColetivos: AvisoColetivo[];
  currentUserUid: string;
  onSelectDay: (isoDate: string) => void;
  onRecordFalta: AcaoRegistrarFalta;
  onDeleteFalta: (faltaId: string) => Promise<void>;
  onPublishAviso: AcaoPublicarAviso;
}

/** Aulas da data selecionada, feriado ou dia livre. */
export const AulasDoDia: React.FC<AulasDoDiaProps> = ({
  todayStr,
  selectedDayStr,
  diaLivre,
  proxima,
  aulasDoDia,
  semestreConfig,
  comunidadeMap,
  semAulaConsensoMap,
  avisosColetivos,
  currentUserUid,
  onSelectDay,
  onRecordFalta,
  onDeleteFalta,
  onPublishAviso,
}) => {
  const selectedDow = getDiaSemanaFromIso(selectedDayStr);

  return (
    <section className="bento-card p-5 sm:p-7 space-y-4" aria-labelledby="aulas-hoje-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="aulas-hoje-heading"
            className="text-lg font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]"
          >
            {selectedDayStr === todayStr
              ? 'Aulas de hoje'
              : `Aulas de ${
                  selectedDow >= 1 && selectedDow <= 6
                    ? DIA_SEMANA_LABELS[selectedDow as DiaSemana].full
                    : 'Domingo'
                }`}
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#A5B4FC] font-mono tabular-nums">
            {formatDatePtBr(selectedDayStr)}
            {selectedDayStr !== todayStr && ' · Visualizando dia da semana'}
          </p>
        </div>
        {selectedDayStr !== todayStr && (
          <button
            type="button"
            onClick={() => onSelectDay(todayStr)}
            className="min-h-[36px] px-3 py-1 rounded-xl bg-[#E6E9F0] dark:bg-[#142263] border border-transparent dark:border-[#24368A] text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] hover:bg-slate-300/70 dark:hover:border-[#3B52B8] transition-colors"
          >
            Voltar para hoje
          </button>
        )}
      </div>

      {diaLivre ? (
        <div className="rounded-2xl bg-[#E6E9F0]/60 dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] p-5 flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-[#EC1580] shrink-0" aria-hidden="true" />
          <div>
            <p className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
              {diaLivre.titulo}
            </p>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {diaLivre.texto}
            </p>
            {proxima && (
              <p className="mt-1 text-xs font-bold text-[#0E1A59] dark:text-[#F8FAFC]">
                Próxima aula: {DIA_SEMANA_LABELS[getDiaSemanaFromIso(proxima.data) as DiaSemana].full.toLowerCase()},{' '}
                {formatDatePtBr(proxima.data)}, às {proxima.horarioInicio}. {proxima.nome}.
              </p>
            )}
          </div>
        </div>
      ) : aulasDoDia.length === 0 ? (
        <div className="rounded-2xl bg-[#E6E9F0]/60 dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] p-5 flex items-center gap-3">
          <CalendarX2
            className="w-5 h-5 text-[#0E1A59] dark:text-[#60A5FA] shrink-0"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
              Dia livre na sua grade
            </p>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Nenhuma disciplina cadastrada acontece neste dia da semana.
            </p>
            {proxima && (
              <p className="mt-1 text-xs font-bold text-[#0E1A59] dark:text-[#F8FAFC]">
                Próxima aula: {DIA_SEMANA_LABELS[getDiaSemanaFromIso(proxima.data) as DiaSemana].full.toLowerCase()},{' '}
                {formatDatePtBr(proxima.data)}, às {proxima.horarioInicio}. {proxima.nome}.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {aulasDoDia.map((aula) => (
            <AulaCard
              key={aula.materia.id}
              aula={aula}
              isoDate={selectedDayStr}
              semestreId={semestreConfig.id}
              comunidadeMap={comunidadeMap}
              semAulaConsensoMap={semAulaConsensoMap}
              avisosColetivos={avisosColetivos}
              currentUserUid={currentUserUid}
              onRecordFalta={onRecordFalta}
              onDeleteFalta={onDeleteFalta}
              onPublishAviso={onPublishAviso}
            />
          ))}
        </div>
      )}
    </section>
  );
};
