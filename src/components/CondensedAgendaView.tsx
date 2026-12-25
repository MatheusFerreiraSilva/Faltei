import React, { useMemo, useState } from 'react';
import { TURMA_ATIVA } from '../config';
import {
  BookmarkPlus,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Presentation,
  Share2,
  Sparkles,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AvisoColetivo,
  AvisoColetivoTipo,
  SemestreConfig,
  UserEvento,
  UserEventoTipo,
  UserFalta,
  UserMateria,
} from '../types/domain';
import {
  AgendaFilterGroup,
  buildCondensedAgendaGroups,
  CondensedAgendaItem,
  EvaluativeEventType,
  getSuggestedEventHorario,
} from '../utils/agenda';
import { getCalendarBadgeMeta } from '../utils/calendar';
import { resolveDisciplinaKey } from '../utils/disciplinaKey';

interface CondensedAgendaViewProps {
  todayStr: string;
  semestreConfig: SemestreConfig;
  materias: UserMateria[];
  faltas: UserFalta[];
  eventos: UserEvento[];
  avisosColetivos: AvisoColetivo[];
  currentUserUid: string;
  isAdmin: boolean;
  onAddEvento: (params: {
    materia?: UserMateria;
    disciplinaNome?: string;
    data: string;
    tipo: UserEventoTipo;
    titulo: string;
    detalhes?: string;
    grupo?: string;
    horario?: string;
  }) => Promise<unknown>;
  onDeleteEvento: (eventoId: string) => Promise<void>;
  onPublishAviso: (params: {
    materia: UserMateria;
    data: string;
    tipo: AvisoColetivoTipo;
    mensagem: string;
  }) => Promise<void>;
  onConfirmAviso: (avisoId: string) => Promise<void>;
  onDeleteAviso: (avisoId: string) => Promise<void>;
  onOpenDateInMonth?: (isoDate: string) => void;
}

const AGENDA_FILTERS: Array<{ id: AgendaFilterGroup; label: string }> = [
  { id: 'todos', label: 'Todos' },
  { id: 'provas_testes', label: 'Provas & Testes' },
  { id: 'seminarios_apresentacoes', label: 'Seminários & Apresentações' },
  { id: 'trabalhos', label: 'Trabalhos' },
];

const EVAL_FORM_TYPES: Array<{
  tipo: EvaluativeEventType;
  label: string;
  placeholderTitulo: string;
}> = [
  { tipo: 'prova', label: 'Prova', placeholderTitulo: 'Ex.: P1 Teórica — Sistema Cardiorrespiratório' },
  { tipo: 'teste', label: 'Teste', placeholderTitulo: 'Ex.: Teste prático de lâminas' },
  { tipo: 'seminario', label: 'Seminário', placeholderTitulo: 'Ex.: Seminário integrador de casos' },
  { tipo: 'apresentacao', label: 'Apresentação', placeholderTitulo: 'Ex.: Apresentação de caso clínico' },
  { tipo: 'trabalho', label: 'Trabalho', placeholderTitulo: 'Ex.: Entrega do fichamento / resenha' },
  { tipo: 'trabalho_grupo', label: 'Trab. Grupo', placeholderTitulo: 'Ex.: Projeto coletivo em equipe' },
];

function renderEventIcon(tipo: EvaluativeEventType, className = 'w-3.5 h-3.5') {
  switch (tipo) {
    case 'prova':
    case 'teste':
      return <ClipboardCheck className={className} aria-hidden="true" />;
    case 'seminario':
    case 'apresentacao':
      return <Presentation className={className} aria-hidden="true" />;
    case 'trabalho_grupo':
      return <Users className={className} aria-hidden="true" />;
    case 'trabalho':
    default:
      return <FileText className={className} aria-hidden="true" />;
  }
}

export const CondensedAgendaView: React.FC<CondensedAgendaViewProps> = ({
  todayStr,
  semestreConfig,
  materias,
  faltas,
  eventos,
  avisosColetivos,
  currentUserUid,
  isAdmin,
  onAddEvento,
  onDeleteEvento,
  onPublishAviso,
  onConfirmAviso,
  onDeleteAviso,
  onOpenDateInMonth,
}) => {
  const [filter, setFilter] = useState<AgendaFilterGroup>('todos');
  const [showPast, setShowPast] = useState(false);
  const [expandedVesperaIds, setExpandedVesperaIds] = useState<Record<string, boolean>>({});

  // "+ Novo Evento" modal / drawer
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [evTipo, setEvTipo] = useState<EvaluativeEventType>('prova');
  const [evMateriaId, setEvMateriaId] = useState<string>(materias[0]?.id || '__custom__');
  const [evCustomDisciplina, setEvCustomDisciplina] = useState('');
  const [evData, setEvData] = useState<string>(todayStr);
  const [evTitulo, setEvTitulo] = useState('');
  const [evGrupo, setEvGrupo] = useState('');
  const [evHorario, setEvHorario] = useState('');
  const [evObsSala, setEvObsSala] = useState('');
  const [evCompartilharTurma, setEvCompartilharTurma] = useState(false);
  const [saving, setSaving] = useState(false);

  const groups = useMemo(
    () =>
      buildCondensedAgendaGroups({
        todayStr,
        semestreConfig,
        materias,
        faltas,
        eventos,
        avisosColetivos,
        filter,
        showPast,
      }),
    [avisosColetivos, eventos, faltas, filter, materias, semestreConfig, showPast, todayStr]
  );

  const totalItems = useMemo(
    () => groups.reduce((acc, g) => acc + g.items.length, 0),
    [groups]
  );

  const selectedMateria = useMemo(
    () => materias.find((m) => m.id === evMateriaId),
    [evMateriaId, materias]
  );

  const openCreateModal = (presetTipo?: EvaluativeEventType) => {
    const targetMatId = materias[0]?.id || '__custom__';
    const targetMat = materias.find((m) => m.id === targetMatId);
    if (presetTipo) setEvTipo(presetTipo);
    setEvMateriaId(targetMatId);
    setEvData(todayStr);
    setEvHorario(getSuggestedEventHorario(targetMat, todayStr) || '');
    setEvTitulo('');
    setEvGrupo('');
    setEvObsSala('');
    setEvCustomDisciplina('');
    setEvCompartilharTurma(false);
    setShowCreateModal(true);
  };

  const handleChangeFormMateria = (newId: string) => {
    setEvMateriaId(newId);
    const mat = materias.find((m) => m.id === newId);
    const suggested = getSuggestedEventHorario(mat, evData);
    if (suggested) setEvHorario(suggested);
  };

  const handleChangeFormData = (newDate: string) => {
    setEvData(newDate);
    const suggested = getSuggestedEventHorario(selectedMateria, newDate);
    if (suggested) setEvHorario(suggested);
  };

  const handleSubmitEvento = async (e: React.FormEvent) => {
    e.preventDefault();
    const tituloTrim = evTitulo.trim();
    if (tituloTrim.length < 2 || !evData) return;
    const disciplinaNome = selectedMateria
      ? selectedMateria.nome
      : evCustomDisciplina.trim();
    if (!disciplinaNome) return;

    setSaving(true);
    try {
      if (evCompartilharTurma && selectedMateria) {
        const msgParts = [
          tituloTrim,
          evGrupo.trim() ? `Grupo: ${evGrupo.trim()}` : '',
          evHorario.trim() ? `Horário: ${evHorario.trim()}` : '',
          evObsSala.trim(),
        ].filter(Boolean);
        await onPublishAviso({
          materia: selectedMateria,
          data: evData,
          tipo: evTipo,
          mensagem: msgParts.join(' · ').slice(0, 240),
        });
      } else {
        await onAddEvento({
          materia: selectedMateria,
          disciplinaNome,
          data: evData,
          tipo: evTipo,
          titulo: tituloTrim,
          grupo: evGrupo.trim() || undefined,
          horario: evHorario.trim() || undefined,
          detalhes: evObsSala.trim() || undefined,
        });
      }
      setShowCreateModal(false);
    } finally {
      setSaving(false);
    }
  };

  const toggleVespera = (itemId: string) => {
    setExpandedVesperaIds((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const activeFormOpt =
    EVAL_FORM_TYPES.find((o) => o.tipo === evTipo) || EVAL_FORM_TYPES[0];

  const renderItemCard = (item: CondensedAgendaItem) => {
    const meta = getCalendarBadgeMeta(item.tipo);
    const vesperaOpen = Boolean(expandedVesperaIds[item.id]);
    const isPastItem = item.data < todayStr;
    const aulasLabel =
      item.aulasReaisRestantes === null
        ? null
        : isPastItem
        ? 'Data já concluída'
        : item.aulasReaisRestantes === 0
        ? 'Sem aulas restantes antes da entrega'
        : item.aulasReaisRestantes === 1
        ? 'Falta 1 aula real até lá'
        : `Faltam ${item.aulasReaisRestantes} aulas reais até lá`;

    const verdictTone = !item.eveVerdict.canSkipEve
      ? 'bg-[#FCE7F3] border-[#EC1580]/60 text-[#9D174D] dark:bg-[#EC1580]/15 dark:border-[#EC1580]/60 dark:text-[#FF70B8]'
      : item.eveVerdict.statusAfter === 'CRÍTICO'
      ? 'bg-amber-100 border-amber-400 text-amber-900 dark:bg-amber-500/15 dark:border-amber-400/60 dark:text-amber-200'
      : 'bg-[#DCFCE7]/85 border-[#86EFAC] text-[#166534] dark:bg-emerald-500/15 dark:border-emerald-400/50 dark:text-emerald-200';

    return (
      <div
        key={item.id}
        data-testid={`agenda-item-${item.id}`}
        className="rounded-2xl bg-white dark:bg-[#0D1644] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] hover:border-[#0E1A59] dark:hover:border-[#3B52B8] p-4 space-y-2.5 transition-colors shadow-xs"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${meta.badgeClass}`}
              >
                {renderEventIcon(item.tipo, 'w-3 h-3')}
                <span>{meta.label}</span>
              </span>
              {item.source === 'collective' && (
                <span className="px-2 py-0.5 rounded-full bg-[#E6E9F0] dark:bg-[#142263] text-[#0E1A59] dark:text-[#A5B4FC] border border-[#CBD5E1] dark:border-[#24368A] text-[10px] font-extrabold whitespace-nowrap">
                  Turma · {item.autorNome || 'Colega'}
                </span>
              )}
              {item.grupo && (
                <span className="px-2 py-0.5 rounded-full bg-[#EDE9FE] dark:bg-violet-500/20 text-[#6D28D9] dark:text-violet-200 text-[10px] font-extrabold whitespace-nowrap">
                  {item.grupo}
                </span>
              )}
              {item.horario && (
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC]">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  {item.horario}
                </span>
              )}
            </div>

            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#EC1580] dark:text-[#FF4DA6] leading-tight">
                {item.disciplinaNome}
              </p>
              <h3 className="text-sm sm:text-[15px] font-black text-[#0E1A59] dark:text-[#F8FAFC] leading-snug">
                {item.titulo}
              </h3>
              {item.detalhes && (
                <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8] mt-0.5">
                  {item.detalhes}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {item.rawEvento && (
              <button
                type="button"
                onClick={() => onDeleteEvento(item.rawEvento!.id)}
                aria-label={`Remover ${item.titulo}`}
                className="min-h-[34px] min-w-[34px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#475569] dark:text-[#94A3B8] hover:text-[#EC1580] dark:hover:text-[#FF2E93] flex items-center justify-center transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            {item.rawAviso && (item.rawAviso.autorUid === currentUserUid || isAdmin) && (
              <button
                type="button"
                onClick={() => onDeleteAviso(item.rawAviso!.id)}
                aria-label="Remover aviso da turma"
                className="min-h-[34px] min-w-[34px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#475569] dark:text-[#94A3B8] hover:text-[#EC1580] dark:hover:text-[#FF2E93] flex items-center justify-center transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Real classes countdown + 1-tap Posso faltar na véspera? + Collective actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#E2E8F0] dark:border-[#24368A]">
          <div className="flex flex-wrap items-center gap-2">
            {aulasLabel && (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums font-bold text-[#0E1A59] dark:text-[#A5B4FC]">
                <CalendarCheck className="w-3.5 h-3.5 text-[#0E1A59] dark:text-[#60A5FA]" aria-hidden="true" />
                <span>{aulasLabel}</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!isPastItem && (
              <button
                type="button"
                data-testid={`btn-vespera-${item.id}`}
                aria-expanded={vesperaOpen}
                onClick={() => toggleVespera(item.id)}
                className={`min-h-[34px] px-3 rounded-xl border-[1.5px] text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  vesperaOpen
                    ? 'bg-[#0E1A59] text-white border-[#0E1A59] dark:bg-[#2563EB] dark:border-[#2563EB]'
                    : 'bg-[#E6E9F0]/65 dark:bg-[#142263] text-[#0E1A59] dark:text-[#F8FAFC] border-[#CBD5E1] dark:border-[#24368A] hover:border-[#EC1580]'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#EC1580] dark:text-[#FF4DA6]" aria-hidden="true" />
                <span>Posso faltar na véspera?</span>
              </button>
            )}

            {item.rawAviso && (
              <>
                {!eventos.some(
                  (e) =>
                    e.data === item.data &&
                    e.tipo === item.tipo &&
                    e.disciplinaKey === item.rawAviso!.disciplinaKey
                ) && (
                  <button
                    type="button"
                    onClick={() =>
                      onAddEvento({
                        materia: item.materia,
                        disciplinaNome: item.disciplinaNome,
                        data: item.data,
                        tipo: item.tipo,
                        titulo: item.titulo.slice(0, 120),
                      })
                    }
                    className="min-h-[34px] px-2.5 rounded-xl bg-[#E0E7FF] dark:bg-[#1E2E78] text-[#0E1A59] dark:text-[#A5B4FC] text-[11px] font-extrabold inline-flex items-center gap-1 hover:bg-[#c7d2fe] dark:hover:bg-[#283B96] transition-colors whitespace-nowrap"
                  >
                    <BookmarkPlus className="w-3 h-3" aria-hidden="true" />
                    <span>Salvar</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={Boolean(item.rawAviso.confirmadoPorMim)}
                  onClick={() => onConfirmAviso(item.rawAviso!.id)}
                  className={`min-h-[34px] px-2.5 rounded-xl border-[1.5px] text-[11px] font-extrabold inline-flex items-center gap-1 ${
                    item.rawAviso.confirmadoPorMim
                      ? 'bg-[#E6E9F0] dark:bg-[#142263] text-[#0E1A59] dark:text-[#A5B4FC] border-[#CBD5E1] dark:border-[#24368A]'
                      : 'bg-white dark:bg-[#0D1644] text-[#0E1A59] dark:text-[#F8FAFC] border-[#CBD5E1] dark:border-[#24368A]'
                  }`}
                >
                  <ThumbsUp className="w-3 h-3" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{item.rawAviso.confirmacoes}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {vesperaOpen && (
          <div
            data-testid={`vespera-verdict-${item.id}`}
            className={`rounded-xl border-[1.5px] p-3 text-xs font-bold flex items-start gap-2 leading-snug ${verdictTone}`}
          >
            {item.eveVerdict.canSkipEve ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1 min-w-0">
              <p className="font-extrabold">
                Análise da véspera ({item.eveVerdict.eveDate.split('-').reverse().slice(0, 2).join('/')}):
              </p>
              <p className="font-semibold">{item.eveVerdict.reason}</p>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4" data-testid="condensed-agenda-view">
      {/* Header + Filter Chips + + Novo Evento */}
      <section className="bento-card p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#0E1A59] dark:text-[#F8FAFC]">
              Agenda de Entregas &amp; Provas
            </h2>
            <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              Apenas datas avaliativas em ordem cronológica ·{' '}
              <span className="font-mono tabular-nums font-bold text-[#0E1A59] dark:text-[#60A5FA]">
                {totalItems}
              </span>{' '}
              {totalItems === 1 ? 'entrega listada' : 'entregas listadas'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPast((v) => !v)}
              className="min-h-[38px] px-3 rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] bg-white dark:bg-[#142263] text-[11px] font-extrabold text-[#475569] dark:text-[#A5B4FC] hover:text-[#0E1A59] dark:hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              {showPast ? (
                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{showPast ? 'Ocultar passados' : 'Mostrar passados'}</span>
            </button>

            <button
              type="button"
              data-testid="btn-novo-evento-agenda"
              onClick={() => openCreateModal('prova')}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#EC1580] text-white text-xs font-extrabold hover:bg-[#d11170] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
              <span>+ Novo Evento</span>
            </button>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filtrar agenda de entregas e provas"
        >
          {AGENDA_FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`min-h-[36px] px-3 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0E1A59] text-white dark:bg-[#2563EB] dark:text-white'
                    : 'bg-[#E6E9F0]/75 dark:bg-[#142263] text-[#475569] dark:text-[#A5B4FC] hover:text-[#0E1A59] dark:hover:text-white border border-[#CBD5E1] dark:border-[#24368A]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Chronological Condensed Timeline */}
      {groups.length === 0 ? (
        <section className="bento-card p-7 sm:p-10 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FCE7F3] dark:bg-[#EC1580]/20 text-[#EC1580] dark:text-[#FF4DA6] flex items-center justify-center">
            <ClipboardCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="text-base font-black text-[#0E1A59] dark:text-[#F8FAFC]">
            Nenhuma prova ou entrega cadastrada neste filtro
          </h3>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] max-w-md mx-auto">
            Adicione suas P1, P2, testes, seminários, apresentações ou trabalhos em grupo para ver
            a linha do tempo condensada e consultar se pode faltar na véspera.
          </p>
          <button
            type="button"
            onClick={() => openCreateModal('prova')}
            className="min-h-[42px] px-4 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6] inline-flex items-center gap-1.5"
          >
            <CalendarPlus className="w-4 h-4" aria-hidden="true" />
            <span>Agendar primeira entrega</span>
          </button>
        </section>
      ) : (
        <div className="space-y-2">
          {groups.map((group) => {
            const countdownCls =
              group.countdownUrgency === 'today'
                ? 'bg-[#EC1580] text-white'
                : group.countdownUrgency === 'soon'
                ? 'bg-[#FCE7F3] text-[#BE185D] border border-[#F9A8D4] dark:bg-[#EC1580]/25 dark:text-[#FF70B8] dark:border-[#EC1580]/50'
                : group.countdownUrgency === 'past'
                ? 'bg-slate-200 text-slate-600 dark:bg-[#142263] dark:text-[#94A3B8]'
                : 'bg-[#E0E7FF] text-[#0E1A59] dark:bg-[#1E2E78] dark:text-[#A5B4FC]';

            return (
              <div key={group.data} className="space-y-2">
                {group.freeDaysGapFromPrev > 0 && (
                  <div className="pl-5 sm:pl-7 py-1 flex items-center gap-2">
                    <span className="h-4 border-l-2 border-dashed border-[#CBD5E1] dark:border-[#24368A]" />
                    <span className="text-[11px] font-bold text-[#64748B] dark:text-[#94A3B8] font-mono tabular-nums">
                      {group.freeDaysGapFromPrev === 1
                        ? '1 dia livre entre entregas'
                        : `${group.freeDaysGapFromPrev} dias livres entre entregas`}
                    </span>
                  </div>
                )}

                <div className="relative pl-5 sm:pl-7 border-l-2 border-dashed border-[#CBD5E1] dark:border-[#24368A] space-y-2.5 pb-2">
                  {/* Timeline Node Dot */}
                  <span
                    className={`absolute -left-[7px] top-1.5 w-3 h-3 rounded-full ring-4 ring-[#E6E9F0] dark:ring-[#060B26] ${
                      group.countdownUrgency === 'today' || group.countdownUrgency === 'soon'
                        ? 'bg-[#EC1580]'
                        : 'bg-[#0E1A59] dark:bg-[#60A5FA]'
                    }`}
                    aria-hidden="true"
                  />

                  {/* Day Group Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenDateInMonth?.(group.data)}
                        className="text-xs sm:text-sm font-black font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC] hover:text-[#EC1580] dark:hover:text-[#FF4DA6] transition-colors"
                      >
                        {group.dateHeader}
                      </button>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold font-mono tabular-nums whitespace-nowrap ${countdownCls}`}
                      >
                        {group.countdownLabel}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {group.items.map((item) => renderItemCard(item))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* + Novo Evento Modal */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#09113B]/60 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agenda-novo-evento-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreateModal(false);
          }}
        >
          <form
            onSubmit={handleSubmitEvento}
            className="w-full sm:max-w-lg bg-white dark:bg-[#142263] rounded-t-3xl sm:rounded-3xl border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] shadow-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3
                  id="agenda-novo-evento-title"
                  className="text-base sm:text-lg font-black text-[#0E1A59] dark:text-[#F8FAFC]"
                >
                  Nova Prova ou Entrega
                </h3>
                <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                  Adicione à linha do tempo avaliativa e ao calendário mensal
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                aria-label="Fechar modal de novo evento"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white dark:bg-[#0D1644] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#0E1A59] dark:text-[#F8FAFC] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {EVAL_FORM_TYPES.map((opt) => {
                const active = evTipo === opt.tipo;
                return (
                  <button
                    key={opt.tipo}
                    type="button"
                    onClick={() => setEvTipo(opt.tipo)}
                    className={`min-h-[38px] px-2.5 rounded-xl border-[1.5px] text-[11px] font-extrabold inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-[#0E1A59] text-white border-[#0E1A59] dark:bg-[#2563EB] dark:border-[#2563EB]'
                        : 'bg-white dark:bg-[#0D1644] text-[#0E1A59] dark:text-[#F8FAFC] border-[#CBD5E1] dark:border-[#24368A]'
                    }`}
                  >
                    {renderEventIcon(opt.tipo, 'w-3.5 h-3.5 shrink-0')}
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="agenda-ev-data"
                  className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
                >
                  Data
                </label>
                <input
                  id="agenda-ev-data"
                  type="date"
                  required
                  value={evData}
                  onChange={(e) => handleChangeFormData(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]"
                />
              </div>

              <div>
                <label
                  htmlFor="agenda-ev-horario"
                  className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
                >
                  Horário (opcional)
                </label>
                <input
                  id="agenda-ev-horario"
                  type="text"
                  maxLength={16}
                  value={evHorario}
                  onChange={(e) => setEvHorario(e.target.value)}
                  placeholder="Ex.: 08:00"
                  className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="agenda-ev-materia"
                className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
              >
                Disciplina
              </label>
              <select
                id="agenda-ev-materia"
                value={evMateriaId}
                onChange={(e) => handleChangeFormMateria(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-bold text-[#0E1A59] dark:text-[#F8FAFC]"
              >
                {materias.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
                <option value="__custom__">Outra disciplina manual...</option>
              </select>
            </div>

            {(!selectedMateria || evMateriaId === '__custom__') && (
              <div>
                <label
                  htmlFor="agenda-ev-custom-mat"
                  className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
                >
                  Nome da disciplina
                </label>
                <input
                  id="agenda-ev-custom-mat"
                  type="text"
                  required
                  value={evCustomDisciplina}
                  onChange={(e) => setEvCustomDisciplina(e.target.value)}
                  placeholder="Ex.: Semiologia Médica"
                  className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="agenda-ev-titulo"
                className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
              >
                Descrição curta
              </label>
              <input
                id="agenda-ev-titulo"
                type="text"
                required
                minLength={2}
                maxLength={160}
                value={evTitulo}
                onChange={(e) => setEvTitulo(e.target.value)}
                placeholder={activeFormOpt.placeholderTitulo}
                className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
              />
            </div>

            {evTipo === 'trabalho_grupo' && (
              <div>
                <label
                  htmlFor="agenda-ev-grupo"
                  className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
                >
                  Grupo / Integrantes (opcional)
                </label>
                <input
                  id="agenda-ev-grupo"
                  type="text"
                  maxLength={100}
                  value={evGrupo}
                  onChange={(e) => setEvGrupo(e.target.value)}
                  placeholder="Ex.: Grupo 3 (Ana, João)"
                  className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="agenda-ev-obs-sala"
                className="block text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC] mb-1"
              >
                Observação / Sala (opcional)
              </label>
              <input
                id="agenda-ev-obs-sala"
                type="text"
                maxLength={240}
                value={evObsSala}
                onChange={(e) => setEvObsSala(e.target.value)}
                placeholder="Ex.: Anfiteatro 4º andar · Matéria das aulas 1 a 6"
                className="w-full min-h-[42px] rounded-xl border-[1.5px] border-[#CBD5E1] dark:border-[#2B3F99] bg-white dark:bg-[#091036] px-3 text-xs font-semibold text-[#0E1A59] dark:text-[#F8FAFC] dark:placeholder:text-[#64748B]"
              />
            </div>

            {TURMA_ATIVA && selectedMateria && (
              <label className="flex items-center gap-2 rounded-xl bg-[#E6E9F0]/60 dark:bg-[#0D1644] border border-[#CBD5E1] dark:border-[#24368A] px-3 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={evCompartilharTurma}
                  onChange={(e) => setEvCompartilharTurma(e.target.checked)}
                  className="w-4 h-4 accent-[#EC1580]"
                />
                <Share2 className="w-3.5 h-3.5 text-[#EC1580] shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-bold text-[#0E1A59] dark:text-[#F8FAFC]">
                  Compartilhar com a turma ({resolveDisciplinaKey(selectedMateria)})
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={saving || evTitulo.trim().length < 2}
              className="w-full min-h-[46px] rounded-xl bg-[#EC1580] text-white text-xs sm:text-sm font-extrabold hover:bg-[#d11170] disabled:opacity-60 transition-colors"
            >
              {saving ? 'Salvando...' : 'Salvar entrega na agenda'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
