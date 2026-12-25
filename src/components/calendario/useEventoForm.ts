import { FormEvent, useState } from 'react';
import { UserEventoTipo, UserMateria } from '../../types/domain';
import { AcaoAdicionarEvento, AcaoPublicarAviso } from '../tabActions';

export const EVENT_TYPE_OPTIONS: Array<{
  tipo: UserEventoTipo;
  label: string;
  placeholderTitulo: string;
}> = [
  { tipo: 'prova', label: 'Prova', placeholderTitulo: 'Ex.: P1 / P2 — Conteúdo teórico' },
  { tipo: 'teste', label: 'Teste', placeholderTitulo: 'Ex.: Teste prático de lâminas' },
  { tipo: 'trabalho', label: 'Trabalho', placeholderTitulo: 'Ex.: Entrega do fichamento ou caso' },
  {
    tipo: 'trabalho_grupo',
    label: 'Trab. Grupo',
    placeholderTitulo: 'Ex.: Apresentação clínica em equipe',
  },
  { tipo: 'seminario', label: 'Seminário', placeholderTitulo: 'Ex.: Seminário integrador' },
  { tipo: 'apresentacao', label: 'Apresentação', placeholderTitulo: 'Ex.: Apresentação oral de caso' },
  { tipo: 'sem_aula', label: 'Não tem aula', placeholderTitulo: 'Ex.: Professor liberou / Congresso' },
];

interface UseEventoFormParams {
  data: string;
  materias: UserMateria[];
  onAddEvento: AcaoAdicionarEvento;
  onPublishAviso: AcaoPublicarAviso;
}

/** Rascunho do novo evento. Fica fora do formulário para sobreviver a fechar e reabrir. */
export function useEventoForm({ data, materias, onAddEvento, onPublishAviso }: UseEventoFormParams) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [evTipo, setEvTipo] = useState<UserEventoTipo>('prova');
  const [evMateriaId, setEvMateriaId] = useState<string>(() => materias[0]?.id || '__custom__');
  const [evCustomDisciplina, setEvCustomDisciplina] = useState('');
  const [evTitulo, setEvTitulo] = useState('');
  const [evGrupo, setEvGrupo] = useState('');
  const [evHorario, setEvHorario] = useState('');
  const [evDetalhes, setEvDetalhes] = useState('');
  const [evCompartilharTurma, setEvCompartilharTurma] = useState(false);
  const [savingEvento, setSavingEvento] = useState(false);

  const selectedMateria = materias.find((m) => m.id === evMateriaId);
  const activeTipoOption = EVENT_TYPE_OPTIONS.find((o) => o.tipo === evTipo) || EVENT_TYPE_OPTIONS[0];

  const openForm = (presetTipo?: UserEventoTipo) => {
    if (presetTipo) setEvTipo(presetTipo);
    if ((!evMateriaId || evMateriaId === '__custom__') && materias[0]) {
      setEvMateriaId(materias[0].id);
    }
    setShowCreateForm(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const tituloTrim = evTitulo.trim();
    if (tituloTrim.length < 2) return;
    const disciplinaNome = selectedMateria
      ? selectedMateria.nome
      : evCustomDisciplina.trim();
    if (!disciplinaNome) return;

    setSavingEvento(true);
    try {
      if (evCompartilharTurma && selectedMateria) {
        const msgParts = [
          tituloTrim,
          evGrupo.trim() ? `Grupo: ${evGrupo.trim()}` : '',
          evHorario.trim() ? `Horário: ${evHorario.trim()}` : '',
          evDetalhes.trim(),
        ].filter(Boolean);
        await onPublishAviso({
          materia: selectedMateria,
          data,
          tipo: evTipo,
          mensagem: msgParts.join(' · ').slice(0, 240),
        });
      } else {
        await onAddEvento({
          materia: selectedMateria,
          disciplinaNome,
          data,
          tipo: evTipo,
          titulo: tituloTrim,
          detalhes: evDetalhes.trim() || undefined,
          grupo: evGrupo.trim() || undefined,
          horario: evHorario.trim() || undefined,
        });
      }
      setEvTitulo('');
      setEvGrupo('');
      setEvHorario('');
      setEvDetalhes('');
      setEvCustomDisciplina('');
      setShowCreateForm(false);
    } finally {
      setSavingEvento(false);
    }
  };

  return {
    showCreateForm,
    setShowCreateForm,
    evTipo,
    setEvTipo,
    evMateriaId,
    setEvMateriaId,
    evCustomDisciplina,
    setEvCustomDisciplina,
    evTitulo,
    setEvTitulo,
    evGrupo,
    setEvGrupo,
    evHorario,
    setEvHorario,
    evDetalhes,
    setEvDetalhes,
    evCompartilharTurma,
    setEvCompartilharTurma,
    savingEvento,
    selectedMateria,
    activeTipoOption,
    openForm,
    handleSubmit,
  };
}

export type EventoFormState = ReturnType<typeof useEventoForm>;
