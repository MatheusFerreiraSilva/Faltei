import React from 'react';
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
import { Icone } from '../visual/Icone';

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

const MODELOS: Array<{ id: Modelo; titulo: string }> = [
  { id: 'porcentagem', titulo: 'Por porcentagem' },
  { id: 'numero', titulo: 'Por número de faltas' },
  { id: 'aulas', titulo: 'Por porcentagem das aulas' },
];

const modeloDe = (r: RegraFalta): Modelo =>
  r.regraModo === 'limite_fixo' ? 'numero' : r.regraModo === 'por_encontros' ? 'aulas' : 'porcentagem';

const CampoNumero: React.FC<{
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
    <>
      <div className="seg" role="group" aria-label="Como contar as faltas">
        {MODELOS.map((m) => (
          <button key={m.id} type="button" aria-pressed={modelo === m.id} onClick={() => escolher(m.id)}>
            {m.titulo}
          </button>
        ))}
      </div>

      <div className="frase">
        {modelo === 'numero' ? (
          <>
            A aula tem{' '}
            <CampoNumero
              rotulo="Horas de aula por semana"
              valor={regra.horasSemanais ?? semanais}
              min={0.5}
              max={60}
              passo={0.5}
              onChange={(n) => onChange({ ...regra, horasSemanais: n })}
            />{' '}
            h por semana e posso faltar{' '}
            <CampoNumero
              rotulo="Quantas vezes posso faltar"
              valor={regra.limiteFaltas}
              min={0}
              max={100}
              onChange={(n) => onChange({ ...regra, limiteFaltas: n })}
            />{' '}
            {regra.limiteFaltas === 1 ? 'vez' : 'vezes'}
          </>
        ) : (
          <>
            Posso faltar{' '}
            <CampoNumero
              rotulo="Percentual de faltas permitido"
              valor={regra.percentualLimite}
              min={1}
              max={99}
              onChange={(n) => onChange({ ...regra, percentualLimite: n })}
            />
            % de{' '}
            {modelo === 'aulas' ? (
              <span className="whitespace-nowrap">
                <CampoNumero
                  rotulo="Total de aulas no semestre"
                  valor={regra.encontrosTotaisSemestre}
                  min={1}
                  max={400}
                  onChange={(n) => onChange({ ...regra, encontrosTotaisSemestre: n })}
                />{' '}
                aulas
              </span>
            ) : (
              <span className="whitespace-nowrap">
                <CampoNumero
                  rotulo="Carga horária total"
                  valor={regra.cargaHorariaTotal}
                  min={1}
                  max={1000}
                  passo={0.5}
                  onChange={(n) => onChange({ ...regra, cargaHorariaTotal: n })}
                />{' '}
                h
              </span>
            )}
          </>
        )}
      </div>

      {modelo === 'numero' && (
        <p className="apoio">
          Cada dia de aula perdido conta 1 falta, mesmo que seja só um turno.
          {regra.limiteFaltas !== sugestao &&
            ` Para esta grade, o cálculo comum daria ${formatarSaldo(sugestao, 'encontros')}.`}
        </p>
      )}

      {modelo === 'porcentagem' && variosDias && (
        <button
          type="button"
          className="marcar"
          aria-pressed={regra.cotaIsoladaPorDia}
          onClick={() =>
            onChange({
              ...regra,
              cotaIsoladaPorDia: !regra.cotaIsoladaPorDia,
              regraModo: regra.cotaIsoladaPorDia ? 'horas_totais' : 'diferente_por_dia',
            })
          }
        >
          <span className="caixa">
            <Icone nome="ok" />
          </span>
          <span>
            Contar cada dia separado
            <span className="apoio">Teoria e prática com limites próprios</span>
          </span>
        </button>
      )}

      {conferirDuasHoras && (
        <div className="confere">
          <p>Matéria de 2h por semana costuma aceitar só 3 faltas. Confira com o professor.</p>
          <button type="button" className="contorno" onClick={() => usarNumero(3)}>
            Usar 3 faltas
          </button>
        </div>
      )}

      <p role="status" className="efeito">
        {!depois
          ? 'Confira os números.'
          : comparar && saldoAntes !== saldoDepois
            ? `Seu saldo passa de ${saldoAntes} para ${saldoDepois}.`
            : comparar
              ? 'Seu saldo continua o mesmo.'
              : `Você vai poder faltar ${depois.unidade === 'h' ? saldoDepois : `${depois.limiteTotal} ${depois.limiteTotal === 1 ? 'vez' : 'vezes'}`}.`}
      </p>
    </>
  );
};
