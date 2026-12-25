import React, { useId } from 'react';
import { AlertTriangle } from 'lucide-react';
import { SemestreConfig, UserFalta, UserMateria } from '../types/domain';
import { calculateMateriaStats } from '../utils/attendance';
import {
  formatarSaldo,
  horasPorSemana,
  precisaConferirDuasHoras,
  RegraFalta,
  regraValida,
  sugerirLimiteFaltas,
} from '../utils/regra';

interface RegraEditorProps {
  /** Matéria como está hoje (ou o rascunho de uma nova). */
  materia: UserMateria;
  regra: RegraFalta;
  onChange: (regra: RegraFalta) => void;
  semestre: SemestreConfig;
  faltas: UserFalta[];
  todayStr: string;
  /** Mostra "seu saldo passa de X para Y". */
  comparar?: boolean;
}

type Modelo = 'porcentagem' | 'numero' | 'aulas';

const MODELOS: Array<{ id: Modelo; titulo: string; descricao: string }> = [
  { id: 'porcentagem', titulo: 'Porcentagem', descricao: 'O padrão: 75% de presença' },
  { id: 'numero', titulo: 'Número de faltas', descricao: 'Você já sabe quantas pode ter' },
  { id: 'aulas', titulo: 'Porcentagem das aulas', descricao: 'O professor conta por dia' },
];

const modeloDe = (r: RegraFalta): Modelo =>
  r.regraModo === 'limite_fixo' ? 'numero' : r.regraModo === 'por_encontros' ? 'aulas' : 'porcentagem';

const Numero: React.FC<{
  rotulo: string;
  valor: number | undefined;
  min: number;
  max: number;
  passo?: number;
  onChange: (n: number) => void;
}> = ({ rotulo, valor, min, max, passo = 1, onChange }) => (
  <input
    type="number"
    inputMode={passo === 1 ? 'numeric' : 'decimal'}
    aria-label={rotulo}
    min={min}
    max={max}
    step={passo}
    value={valor === undefined || Number.isNaN(valor) ? '' : valor}
    onFocus={(e) => e.target.select()}
    onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
    className="w-[76px] min-h-[44px] mx-1 rounded-xl border-[1.5px] border-[#3448B5] dark:border-[#7F90F0] bg-white dark:bg-[#091036] px-2 text-center text-base font-black tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]"
  />
);

/** Regra de falta escrita como frase, com os números editáveis no lugar. */
export const RegraEditor: React.FC<RegraEditorProps> = ({
  materia,
  regra,
  onChange,
  semestre,
  faltas,
  todayStr,
  comparar = false,
}) => {
  const grupo = useId();
  const modelo = modeloDe(regra);
  const semanais = horasPorSemana(materia.horarios);
  const sugestao = sugerirLimiteFaltas(materia.horarios);
  const variosDias = new Set(materia.horarios.map((h) => h.diaSemana)).size > 1;
  const valida = regraValida(regra);
  const nova: UserMateria = { ...materia, ...regra };
  const depois = valida ? calculateMateriaStats(nova, faltas, semestre, todayStr) : null;
  const antes = comparar ? calculateMateriaStats(materia, faltas, semestre, todayStr) : null;
  const saldoAntes = antes && formatarSaldo(antes.restanteLivre, antes.unidade);
  const saldoDepois = depois && formatarSaldo(depois.restanteLivre, depois.unidade);
  const conferirDuasHoras = valida && precisaConferirDuasHoras(nova);

  const usarNumero = (limite?: number) =>
    onChange({
      ...regra,
      regraModo: 'limite_fixo',
      limiteFaltas: limite ?? regra.limiteFaltas ?? sugestao,
      horasSemanais: regra.horasSemanais ?? semanais,
    });

  const escolher = (id: Modelo) => {
    if (id === modelo) return;
    if (id === 'numero') usarNumero();
    else if (id === 'aulas') onChange({ ...regra, regraModo: 'por_encontros' });
    else
      onChange({
        ...regra,
        regraModo: regra.cotaIsoladaPorDia ? 'diferente_por_dia' : 'horas_totais',
      });
  };

  return (
    <div className="space-y-4 text-[#0E1A59] dark:text-[#F8FAFC]">
      <fieldset className="space-y-2">
        <legend className="text-sm font-extrabold mb-2">Como contar as faltas?</legend>
        {MODELOS.map((m) => (
          <label
            key={m.id}
            className={`flex items-center gap-3 min-h-[52px] rounded-xl border-[1.5px] px-3 py-2 cursor-pointer ${
              modelo === m.id
                ? 'border-[#3448B5] dark:border-[#7F90F0] bg-white dark:bg-[#0D1644]'
                : 'border-[#CBD5E1] dark:border-[#24368A]'
            }`}
          >
            <input
              type="radio"
              name={grupo}
              checked={modelo === m.id}
              onChange={() => escolher(m.id)}
              className="w-5 h-5 shrink-0 accent-[#3448B5]"
            />
            <span>
              <span className="block text-sm font-extrabold">{m.titulo}</span>
              <span className="block text-xs text-[#475569] dark:text-[#A5B4FC]">{m.descricao}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="text-base font-bold leading-[3.1]">
        {modelo === 'numero' ? (
          <>
            A aula tem
            <Numero
              rotulo="Horas de aula por semana"
              valor={regra.horasSemanais ?? semanais}
              min={0.5}
              max={60}
              passo={0.5}
              onChange={(n) => onChange({ ...regra, horasSemanais: n })}
            />
            h por semana e posso faltar
            <Numero
              rotulo="Quantas vezes posso faltar"
              valor={regra.limiteFaltas}
              min={0}
              max={100}
              onChange={(n) => onChange({ ...regra, limiteFaltas: n })}
            />
            {regra.limiteFaltas === 1 ? 'vez.' : 'vezes.'}
          </>
        ) : (
          <>
            Posso faltar
            <Numero
              rotulo="Percentual de faltas permitido"
              valor={regra.percentualLimite}
              min={1}
              max={99}
              onChange={(n) => onChange({ ...regra, percentualLimite: n })}
            />
            % de
            {modelo === 'aulas' ? (
              <span className="whitespace-nowrap">
                <Numero
                  rotulo="Total de aulas no semestre"
                  valor={regra.encontrosTotaisSemestre}
                  min={1}
                  max={400}
                  onChange={(n) => onChange({ ...regra, encontrosTotaisSemestre: n })}
                />
                aulas.
              </span>
            ) : (
              <span className="whitespace-nowrap">
                <Numero
                  rotulo="Carga horária total"
                  valor={regra.cargaHorariaTotal}
                  min={1}
                  max={1000}
                  onChange={(n) => onChange({ ...regra, cargaHorariaTotal: n })}
                />
                h.
              </span>
            )}
          </>
        )}
      </div>

      {modelo === 'numero' && (
        <p className="text-xs text-[#475569] dark:text-[#A5B4FC]">
          Cada dia de aula perdido conta 1 falta, mesmo que seja só um turno.
          {regra.limiteFaltas !== sugestao &&
            ` Para esta grade, o cálculo comum daria ${formatarSaldo(sugestao, 'encontros')}.`}
        </p>
      )}

      {modelo === 'porcentagem' && variosDias && (
        <label className="flex items-center gap-3 min-h-[44px] text-sm font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={regra.cotaIsoladaPorDia}
            onChange={(e) =>
              onChange({
                ...regra,
                cotaIsoladaPorDia: e.target.checked,
                regraModo: e.target.checked ? 'diferente_por_dia' : 'horas_totais',
              })
            }
            className="w-5 h-5 shrink-0 accent-[#3448B5]"
          />
          Contar cada dia separado (teoria e prática com limites próprios)
        </label>
      )}

      {conferirDuasHoras && (
        <div className="rounded-xl bg-[#FFF1D2] dark:bg-amber-500/15 border border-[#E0A93A] p-3 space-y-2 text-sm text-[#5A3D00] dark:text-amber-200">
          <p className="flex items-start gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            Matéria de 2h por semana costuma aceitar só 3 faltas. Confira com o professor.
          </p>
          <button
            type="button"
            onClick={() => usarNumero(3)}
            className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#091036] border border-[#E0A93A] text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]"
          >
            Usar 3 faltas
          </button>
        </div>
      )}

      <p role="status" className="rounded-xl bg-[#E6E9F0] dark:bg-[#091036] p-3 text-sm font-bold">
        {!depois
          ? 'Complete os números para ver o resultado.'
          : comparar && saldoAntes !== saldoDepois
          ? `Seu saldo passa de ${saldoAntes} para ${saldoDepois}.`
          : comparar
          ? `Seu saldo continua em ${saldoDepois}.`
          : `Você vai poder faltar ${depois.unidade === 'h' ? saldoDepois : `${depois.limiteTotal} ${depois.limiteTotal === 1 ? 'vez' : 'vezes'}`}.`}
      </p>
    </div>
  );
};
