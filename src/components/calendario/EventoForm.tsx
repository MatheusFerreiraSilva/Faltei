import React from 'react';
import { TURMA_ATIVA } from '../../config';
import { Share2 } from 'lucide-react';
import { UserMateria } from '../../types/domain';
import { formatDatePtBr } from '../../utils/attendance';
import { resolveDisciplinaKey } from '../../utils/disciplinaKey';
import { renderBadgeIcon } from './badgeIcon';
import { EVENT_TYPE_OPTIONS, EventoFormState } from './useEventoForm';

interface EventoFormProps {
  data: string;
  materias: UserMateria[];
  form: EventoFormState;
}

/** Formulário de prova, trabalho ou aviso na data selecionada. */
export const EventoForm: React.FC<EventoFormProps> = ({
  data,
  materias,
  form,
}) => {
  const {
    activeTipoOption,
    evCompartilharTurma,
    evCustomDisciplina,
    evDetalhes,
    evGrupo,
    evHorario,
    evMateriaId,
    evTipo,
    evTitulo,
    handleSubmit,
    savingEvento,
    selectedMateria,
    setEvCompartilharTurma,
    setEvCustomDisciplina,
    setEvDetalhes,
    setEvGrupo,
    setEvHorario,
    setEvMateriaId,
    setEvTipo,
    setEvTitulo,
  } = form;

  return (
  <form
    onSubmit={handleSubmit}
    className="rounded-2xl bg-[#E6E9F0]/65 dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] p-3.5 space-y-3"
  >
    <p className="text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
      Novo registro em {formatDatePtBr(data)}
    </p>

    {/* Event type selector */}
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
      {EVENT_TYPE_OPTIONS.map((opt) => {
        const active = evTipo === opt.tipo;
        return (
          <button
            key={opt.tipo}
            type="button"
            onClick={() => setEvTipo(opt.tipo)}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border-[1.5px] text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-colors ${
              active
                ? 'bg-[#0E1A59] dark:bg-[#2563EB] text-white border-[#0E1A59] dark:border-[#2563EB]'
                : 'bg-white dark:bg-[#0D1644] text-[#0E1A59] dark:text-[#F8FAFC] border-[#CBD5E1] dark:border-[#24368A]'
            }`}
          >
            {renderBadgeIcon(opt.tipo, 'w-3.5 h-3.5 shrink-0')}
            <span className="truncate">{opt.label}</span>
          </button>
        );
      })}
    </div>

    {/* Discipline selector */}
    <div>
      <label
        htmlFor="cal-ev-materia"
        className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
      >
        Disciplina
      </label>
      <select
        id="cal-ev-materia"
        value={evMateriaId}
        onChange={(e) => setEvMateriaId(e.target.value)}
        className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-2.5 text-xs font-bold text-[#0E1A59] dark:text-[#F8FAFC]"
      >
        {materias.map((m) => (
          <option key={m.id} value={m.id}>
            {m.nome}
          </option>
        ))}
        <option value="__custom__">Outra disciplina / atividade manual...</option>
      </select>
    </div>

    {(!selectedMateria || evMateriaId === '__custom__') && (
      <div>
        <label
          htmlFor="cal-ev-custom-mat"
          className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
        >
          Nome da disciplina
        </label>
        <input
          id="cal-ev-custom-mat"
          type="text"
          required
          value={evCustomDisciplina}
          onChange={(e) => setEvCustomDisciplina(e.target.value)}
          placeholder="Ex.: Semiologia Médica"
          className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
        />
      </div>
    )}

    <div>
      <label
        htmlFor="cal-ev-titulo"
        className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
      >
        Descrição curta
      </label>
      <input
        id="cal-ev-titulo"
        type="text"
        required
        minLength={2}
        maxLength={160}
        value={evTitulo}
        onChange={(e) => setEvTitulo(e.target.value)}
        placeholder={activeTipoOption.placeholderTitulo}
        className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
      />
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {evTipo === 'trabalho_grupo' && (
        <div>
          <label
            htmlFor="cal-ev-grupo"
            className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
          >
            Grupo / Integrantes
          </label>
          <input
            id="cal-ev-grupo"
            type="text"
            maxLength={100}
            value={evGrupo}
            onChange={(e) => setEvGrupo(e.target.value)}
            placeholder="Ex.: Grupo 3 (Ana, João)"
            className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
          />
        </div>
      )}
      <div>
        <label
          htmlFor="cal-ev-horario"
          className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
        >
          Horário (opcional)
        </label>
        <input
          id="cal-ev-horario"
          type="text"
          maxLength={16}
          value={evHorario}
          onChange={(e) => setEvHorario(e.target.value)}
          placeholder="Ex.: 08:00"
          className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
        />
      </div>
    </div>

    <div>
      <label
        htmlFor="cal-ev-detalhes"
        className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
      >
        Observação / Sala (opcional)
      </label>
      <input
        id="cal-ev-detalhes"
        type="text"
        maxLength={240}
        value={evDetalhes}
        onChange={(e) => setEvDetalhes(e.target.value)}
        placeholder="Ex.: Anfiteatro 4º andar · Matéria das aulas 1 a 6"
        className="w-full min-h-[40px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
      />
    </div>

    {TURMA_ATIVA && selectedMateria && (
      <label className="flex items-center gap-2 rounded-xl bg-white dark:bg-[#0D1644] border border-[#CBD5E1] dark:border-[#24368A] px-3 py-2 cursor-pointer">
        <input
          type="checkbox"
          checked={evCompartilharTurma}
          onChange={(e) => setEvCompartilharTurma(e.target.checked)}
          className="w-4 h-4 accent-[#EC1580]"
        />
        <Share2 className="w-3.5 h-3.5 text-[#EC1580] shrink-0" aria-hidden="true" />
        <span className="text-[11px] font-bold text-[#0E1A59] dark:text-[#F8FAFC]">
          Compartilhar no mural coletivo da turma ({resolveDisciplinaKey(selectedMateria)})
        </span>
      </label>
    )}

    <button
      type="submit"
      disabled={savingEvento || evTitulo.trim().length < 2}
      className="w-full min-h-[44px] rounded-xl bg-[#EC1580] text-white text-xs font-extrabold hover:bg-[#d11170] disabled:opacity-60 transition-colors"
    >
      {savingEvento ? 'Salvando...' : 'Salvar no calendário'}
    </button>
  </form>
  );
};
