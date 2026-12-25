import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../contexto';
import { useAgora, useTela } from '../hooks/useAgora';
import { getDiaSemanaFromIso } from '../utils/attendance';
import { DIAS, hora, maiuscula } from '../utils/datas';
import { emHoras, montarSemana } from '../utils/semanaGrade';
import { anima } from '../visual/movimento';
import { PlanejarGrade } from './grade/PlanejarGrade';
import { SemMaterias } from './SemMaterias';

const ALTURA_HORA = 66;

interface TabGradeProps {
  planejando: boolean;
  onPlanejar: (v: boolean) => void;
}

export const TabGrade: React.FC<TabGradeProps> = ({ planejando, onPlanejar }) => {
  const seg = (
    <div className="seg gradeSeg" role="group" aria-label="Qual grade ver">
      <button type="button" aria-pressed={!planejando} onClick={() => onPlanejar(false)}>
        Atual
      </button>
      <button type="button" aria-pressed={planejando} onClick={() => onPlanejar(true)}>
        Próximo semestre
      </button>
    </div>
  );
  return planejando ? <PlanejarGrade seg={seg} onUsada={() => onPlanejar(false)} /> : <GradeAtual seg={seg} />;
};

const GradeAtual: React.FC<{ seg: React.ReactNode }> = ({ seg }) => {
  const { store, abrirMateria, editarGrade } = useApp();
  const agora = useAgora();
  const largo = useTela('(min-width: 768px)');
  const semana = useMemo(() => montarSemana(store.materias), [store.materias]);
  const diaHoje = getDiaSemanaFromIso(store.todayStr);
  const [dia, setDia] = useState(semana.dias.includes(diaHoje) ? diaHoje : 1);
  const antes = useRef(dia);
  const quadro = useRef<HTMLDivElement>(null);
  const y = (h: number) => (h - semana.primeira + 0.4) * ALTURA_HORA;
  const altura = y(semana.ultima) + 14;

  useLayoutEffect(() => {
    const lado = Math.sign(dia - antes.current);
    antes.current = dia;
    if (lado)
      quadro.current?.querySelectorAll('.col.ativa .bl').forEach((e, i) =>
        anima(
          e,
          [{ opacity: 0, transform: `translateX(${lado * 60}px) scale(.96)` }, { opacity: 1, transform: 'none' }],
          { duration: 440, delay: i * 60 }
        )
      );
  }, [dia]);

  const horas: number[] = [];
  for (let h = semana.primeira; h < semana.ultima; h += 2) horas.push(h);
  const estilo = { '--cols': semana.dias.length } as React.CSSProperties;

  return (
    <div className="pag" style={estilo}>
      <header>
        <h1>{largo ? 'Sua semana' : maiuscula(DIAS[dia])}</h1>
        {store.materias.length > 0 && (
          <button type="button" className="contorno" onClick={editarGrade}>
            Editar grade
          </button>
        )}
      </header>
      {seg}
      {store.materias.length === 0 ? (
        <SemMaterias />
      ) : (
        <>
          <div className="dias">
            {semana.dias.map((d) => (
              <button key={d} type="button" aria-pressed={d === dia} aria-label={DIAS[d]} onClick={() => setDia(d)}>
                {maiuscula(DIAS[d].slice(0, 3))}
              </button>
            ))}
          </div>
          <div className="semana" ref={quadro}>
            <div className="horas" style={{ height: altura }}>
              {horas.map((h) => (
                <span key={h} className="num" style={{ top: y(h) }}>
                  {h}h
                </span>
              ))}
            </div>
            {semana.dias.map((d) => {
              const blocos = semana.blocos.filter((b) => b.dia === d);
              const h = emHoras(agora);
              return (
                <div key={d} className={`col vago ${d === dia ? 'ativa' : ''}`} style={{ height: altura }}>
                  <h2>{maiuscula(DIAS[d].slice(0, 3))}</h2>
                  {blocos.length === 0 && !largo && <p className="livreG">Sem aula</p>}
                  {blocos.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      className="bl"
                      data-materia={b.materia.id}
                      style={{
                        top: y(semana.primeira + b.topo),
                        height: b.altura * ALTURA_HORA - 4,
                        left: `calc(6px + (100% - 12px) * ${b.coluna / b.colunas})`,
                        right: `calc(6px + (100% - 12px) * ${1 - (b.coluna + 1) / b.colunas} + ${b.coluna + 1 < b.colunas ? 3 : 0}px)`,
                      }}
                      onClick={(e) => abrirMateria(b.materia.id, e.currentTarget)}
                    >
                      {b.materia.nome}
                      <small>
                        {hora(b.inicio)} às {hora(b.fim)}
                      </small>
                      {b.local && <small>{b.local}</small>}
                    </button>
                  ))}
                  {d === diaHoje && h > semana.primeira && h < semana.ultima && (
                    <span className="agora" style={{ top: y(h) }} />
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
