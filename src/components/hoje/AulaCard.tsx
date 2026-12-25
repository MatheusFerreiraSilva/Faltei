import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  Megaphone,
  RotateCcw,
  Users,
} from 'lucide-react';
import {
  AvisoColetivo,
  DiaSemana,
  DisciplinaComunidade,
  MateriaStats,
  SemAulaConsenso,
  UserFalta,
  UserMateria,
} from '../../types/domain';
import {
  formatDatePtBr,
  formatNumberClean,
  getDiaSemanaFromIso,
  getEffectiveFaltaHoras,
  getPeriodoStyle,
} from '../../utils/attendance';
import {
  getClassSemAulaConsensus,
  getEnrolledCountForMateria,
  resolveDisciplinaKey,
} from '../../utils/disciplinaKey';
import { TURMA_ATIVA } from '../../config';
import { formatarSaldo } from '../../utils/regra';
import { SmartFaltaSelector } from '../SmartFaltaSelector';
import { AcaoPublicarAviso, AcaoRegistrarFalta } from '../tabActions';

export interface AulaDoDia {
  materia: UserMateria;
  horarioResumo: string;
  horarioInicio: string;
  horas: number;
  registros: UserFalta[];
  stats?: MateriaStats;
}

interface AulaCardProps {
  aula: AulaDoDia;
  isoDate: string;
  semestreId: string;
  comunidadeMap: Record<string, DisciplinaComunidade>;
  semAulaConsensoMap: Record<string, SemAulaConsenso>;
  avisosColetivos: AvisoColetivo[];
  currentUserUid: string;
  onRecordFalta: AcaoRegistrarFalta;
  onDeleteFalta: (faltaId: string) => Promise<void>;
  onPublishAviso: AcaoPublicarAviso;
}

/** Uma aula do dia: saldo, avisos da turma e registro de falta. */
export const AulaCard: React.FC<AulaCardProps> = ({
  aula,
  isoDate,
  semestreId,
  comunidadeMap,
  semAulaConsensoMap,
  avisosColetivos,
  currentUserUid,
  onRecordFalta,
  onDeleteFalta,
  onPublishAviso,
}) => {
  const [markingSemAula, setMarkingSemAula] = useState(false);
  const style = getPeriodoStyle(aula.materia.periodo);
  const regs = aula.registros;
  const primaryReg = regs[0];
  const discKey = resolveDisciplinaKey(aula.materia);
  const inscritos = getEnrolledCountForMateria(aula.materia, comunidadeMap);
  const dayAvisos = avisosColetivos.filter(
    (a) => a.disciplinaKey === discKey && a.data === isoDate
  );
  const hasSemAulaAviso = dayAvisos.some((a) => a.tipo === 'sem_aula');
  const consensus = getClassSemAulaConsensus({
    semestreId: aula.materia.semestreId || semestreId,
    disciplinaKey: discKey,
    data: isoDate,
    consensoMap: semAulaConsensoMap,
    avisosColetivos,
    currentUserUid,
  });

  const handleMarkSemAula = async () => {
    setMarkingSemAula(true);
    try {
      await onRecordFalta({
        materiaId: aula.materia.id,
        data: isoDate,
        diaSemana: getDiaSemanaFromIso(isoDate) as DiaSemana,
        horas: aula.horas,
        tipo: 'sem_aula',
        tipoFalta: 'dia_completo',
        horasAbatidas: aula.horas,
      });
    } finally {
      setMarkingSemAula(false);
    }
  };

  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] border-l-4 ${style.leftBorderClass} p-4 space-y-3 hover:border-[#94A3B8] dark:hover:border-[#3B52B8] transition-colors`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#A5B4FC]">
            <span className="font-mono tabular-nums font-bold text-[#0E1A59] dark:text-[#F8FAFC] inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#0E1A59] dark:text-[#60A5FA]" aria-hidden="true" />
              {aula.horarioResumo} ({formatNumberClean(aula.horas)}h)
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold whitespace-nowrap ${style.badgeClass}`}
            >
              {style.label}
            </span>
            {inscritos > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6E9F0] dark:bg-[#091036] text-[#0E1A59] dark:text-[#A5B4FC] border border-transparent dark:border-[#24368A] text-[10px] font-extrabold font-mono tabular-nums whitespace-nowrap">
                <Users className="w-3 h-3" aria-hidden="true" />
                {inscritos} {inscritos === 1 ? 'inscrito' : 'inscritos'}
              </span>
            )}
          </div>
          <h3 className="text-[15px] font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] leading-snug line-clamp-2">
            {aula.materia.nome}
          </h3>
        </div>

        {aula.stats && (
          <span
            className={`font-mono tabular-nums text-xs font-bold whitespace-nowrap ${
              aula.stats.zonaCriticaTerracota
                ? 'text-[#EC1580] dark:text-[#FF70B8]'
                : 'text-[#475569] dark:text-[#A5B4FC]'
            }`}
          >
            Sobra {formatarSaldo(aula.stats.restanteLivre, aula.stats.unidade)}
          </span>
        )}
      </div>

      {aula.stats?.zonaAmarela && (
        <div className="rounded-xl bg-amber-100 text-amber-900 border border-amber-400 dark:bg-amber-500/15 dark:border-amber-400/60 dark:text-amber-300 px-3 py-2 text-[11px] font-extrabold flex items-start gap-2 leading-snug">
          <AlertTriangle
            className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-800 dark:text-amber-300"
            aria-hidden="true"
          />
          <span>
            Atenção: seu saldo é de {formatarSaldo(aula.stats.restanteLivre, aula.stats.unidade)}
          </span>
        </div>
      )}

      {dayAvisos.length > 0 && (
        <div className="rounded-xl bg-[#FCE7F3]/70 dark:bg-[#EC1580]/15 border border-[#EC1580]/30 dark:border-[#EC1580]/60 px-3 py-2 text-xs text-[#0E1A59] dark:text-[#F8FAFC] flex items-start gap-2">
          <Megaphone
            className="w-3.5 h-3.5 text-[#EC1580] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <span className="font-extrabold text-[#BE185D] dark:text-[#FF70B8]">
              Aviso coletivo ({dayAvisos[0].confirmacoes} conf.):
            </span>{' '}
            <span className="font-semibold">{dayAvisos[0].mensagem}</span>
          </div>
        </div>
      )}

      {regs.length === 0 && consensus.count > 0 && (
        <div
          data-testid={`hoje-consensus-${aula.materia.id}`}
          className="rounded-xl bg-[#DCFCE7]/85 dark:bg-emerald-500/15 border border-[#86EFAC] dark:border-emerald-400/50 p-3 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-extrabold text-[#15803D] dark:text-emerald-300">
              {consensus.count}{' '}
              {consensus.count === 1
                ? 'pessoa falou que não teve aula'
                : 'pessoas falaram que não teve aula'}
              {consensus.autorHint ? ` · ${consensus.autorHint}` : ''}
            </p>
            <p className="text-[11px] font-semibold text-[#166534] dark:text-emerald-200">
              Quer marcar Sem Aula também para preservar sua cota?
            </p>
          </div>
          <button
            type="button"
            disabled={markingSemAula}
            onClick={handleMarkSemAula}
            className="min-h-[36px] px-3 rounded-lg bg-[#15803D] dark:bg-emerald-600 text-white text-[11px] font-extrabold hover:bg-[#166534] dark:hover:bg-emerald-500 transition-colors whitespace-nowrap shrink-0"
          >
            Sim, marcar Sem Aula
          </button>
        </div>
      )}

      {regs.length > 0 ? (
        <div className="space-y-2 pt-1">
          {regs.map((reg) => {
            const effH = getEffectiveFaltaHoras(reg);
            const turnoTag =
              reg.tipoFalta === 'turno_manha'
                ? ' · Só Manhã'
                : reg.tipoFalta === 'turno_tarde'
                ? ' · Só Tarde'
                : reg.tipoFalta === 'turno_noite'
                ? ' · Só Noite'
                : reg.tipoFalta === 'parcial'
                ? ' · Parcial'
                : '';
            return (
              <div
                key={reg.id}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <div className="inline-flex items-center gap-2 text-xs font-extrabold">
                  {reg.tipo === 'falta' && (
                    <span className="text-[#0E1A59] dark:text-[#F8FAFC] inline-flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-[#EC1580]" aria-hidden="true" />
                      Falta registrada (−{formatNumberClean(effH)}h{turnoTag})
                    </span>
                  )}
                  {reg.tipo === 'programada' && (
                    <span className="text-[#EC1580] dark:text-[#FF70B8] inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4" aria-hidden="true" />
                      Falta programada (−{formatNumberClean(effH)}h{turnoTag})
                    </span>
                  )}
                  {reg.tipo === 'sem_aula' && (
                    <span className="text-[#475569] dark:text-emerald-300 inline-flex items-center gap-1.5">
                      <CheckCircle2
                        className="w-4 h-4 text-[#15803D] dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      Sem aula{turnoTag} (não conta falta)
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {TURMA_ATIVA &&
                    reg.tipo === 'sem_aula' &&
                    !hasSemAulaAviso &&
                    primaryReg?.id === reg.id && (
                      <button
                        type="button"
                        onClick={() =>
                          onPublishAviso({
                            materia: aula.materia,
                            data: isoDate,
                            tipo: 'sem_aula',
                            mensagem: `Aula de ${aula.materia.nome} cancelada em ${formatDatePtBr(isoDate)}.`,
                          })
                        }
                        className="min-h-[38px] px-3 py-1 rounded-xl bg-[#FCE7F3] dark:bg-[#EC1580]/20 text-[#BE185D] dark:text-[#FF70B8] border border-transparent dark:border-[#EC1580]/50 text-[11px] font-extrabold hover:bg-[#fbcfe8] dark:hover:bg-[#EC1580]/30 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Megaphone className="w-3 h-3" aria-hidden="true" />
                        Avisar turma
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => onDeleteFalta(reg.id)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white dark:bg-[#0D1644] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#94A3B8] dark:hover:border-[#3B52B8] active:scale-95 transition-all inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Desfazer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <SmartFaltaSelector
          materia={aula.materia}
          isoDate={isoDate}
          busy={markingSemAula}
          compact
          onSubmit={onRecordFalta}
        />
      )}
    </div>
  );
};
