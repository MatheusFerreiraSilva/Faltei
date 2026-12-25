import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useApp } from '../../contexto';
import { addDaysIso, getDiaSemanaFromIso } from '../../utils/attendance';
import { aulasDoDia, marcaDoDia } from '../../utils/aulas';
import { DIAS, dataCurta, diaCurto, faixaDeDias, maiuscula, numeroDoDia } from '../../utils/datas';
import { Icone } from '../../visual/Icone';
import { parado } from '../../visual/movimento';

const SEMANAS = 3;
const FALADO = { falta: 'com falta', programada: 'falta marcada', livre: 'sem aula', nada: 'sem falta' };

/** Três semanas até hoje, para acertar o que ficou sem anotar. */
export const FaixaDias: React.FC<{ dia: string; onDia: (iso: string) => void }> = ({ dia, onDia }) => {
  const { store } = useApp();
  const { todayStr: hoje, semestreConfig: semestre, materias, faltas } = store;
  const faixa = useRef<HTMLDivElement>(null);
  const dias = useMemo(
    () =>
      faixaDeDias(addDaysIso(hoje, 1 - SEMANAS * 7), SEMANAS * 7)
        .filter((d) => d >= semestre.dataInicio)
        .map((data) => ({
          data,
          marca: marcaDoDia(faltas, aulasDoDia(materias, semestre, data).length, data),
        })),
    [faltas, hoje, materias, semestre]
  );
  const primeira = useRef(true);
  useLayoutEffect(() => {
    const f = faixa.current;
    const alvo = f?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (!f || !alvo) return;
    const x = alvo.offsetLeft - f.offsetLeft;
    const fora = x < f.scrollLeft || x + alvo.offsetWidth > f.scrollLeft + f.clientWidth;
    if (primeira.current || fora)
      f.scrollTo({ left: x - f.clientWidth / 2, behavior: primeira.current || parado() ? 'auto' : 'smooth' });
    if (primeira.current && dia === hoje) f.scrollLeft = f.scrollWidth;
    primeira.current = false;
  }, [dia, hoje]);

  if (dias.every((d) => d.marca === 'livre')) return null;
  const temAulaHoje = aulasDoDia(materias, semestre, hoje).length > 0;
  const i = dias.findIndex((d) => d.data === dia);
  return (
    <div>
      <div className="ontens" ref={faixa} role="group" aria-label="Escolher o dia">
        {dias.map((d) => (
          <button
            key={d.data}
            type="button"
            className={d.marca === 'livre' ? 'nada' : ''}
            aria-pressed={d.data === dia}
            aria-label={`${maiuscula(dataCurta(d.data))}, ${FALADO[d.marca]}`}
            onClick={() => onDia(d.data)}
          >
            <small>{d.data === hoje ? 'hoje' : diaCurto(d.data)}</small>
            {numeroDoDia(d.data)}
            <u>
              {d.marca === 'falta' && <i />}
              {d.marca === 'programada' && <i className="p" />}
            </u>
          </button>
        ))}
      </div>
      <div className="diaVisto">
        <h2>{dia === hoje ? (temAulaHoje ? 'Aulas de hoje' : 'Hoje') : `${maiuscula(DIAS[getDiaSemanaFromIso(dia)])}, ${numeroDoDia(dia)}/${dia.slice(5, 7)}`}</h2>
        <div className="setas">
          {dia !== hoje && (
            <button type="button" className="texto" onClick={() => onDia(hoje)}>
              Hoje
            </button>
          )}
          <button
            type="button"
            className="redondo"
            aria-label="Dia anterior"
            disabled={i <= 0}
            onClick={() => onDia(dias[i - 1].data)}
          >
            <Icone nome="volta" />
          </button>
          {dia !== hoje && (
            <button
              type="button"
              className="redondo"
              aria-label="Próximo dia"
              onClick={() => onDia(dias[i + 1].data)}
            >
              <Icone nome="vai" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
