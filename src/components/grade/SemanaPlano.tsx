import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { UserMateria } from '../../types/domain';
import { DIAS, hora, maiuscula } from '../../utils/datas';
import { Sinal } from '../../utils/planejar';
import { montarSemana, SemanaGrade } from '../../utils/semanaGrade';
import { Icone } from '../../visual/Icone';
import { anima, MOLA } from '../../visual/movimento';

const GENERICAS = /^(sistema|praticas?|processos|diagnostico|clinica|fund|introducao|tecnicas?|de|da|do|e|em|por|a|as)$/;
/** "Semiologia e Propedêutica do Adulto I" → "Semi I": cabe em um quinto da tela do celular. */
export function sigla(nome: string): string {
  const palavras = nome.replace(/[.,()]/g, ' ').split(/\s+/).filter(Boolean);
  const limpa = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const principal = palavras.find((p) => !GENERICAS.test(limpa(p))) ?? palavras[0];
  const numero = palavras.find((p) => /^[IVX]+$/.test(p));
  return numero ? `${principal.slice(0, 4)} ${numero}` : principal.slice(0, 6);
}

export type EstadoBloco = Sinal['tipo'] | '';

/** A semana desenhada em miniatura, para comparar versões. */
export const Miniatura: React.FC<{ materias: UserMateria[]; batem: ReadonlySet<string> }> = ({ materias, batem }) => {
  const s = useMemo(() => montarSemana(materias), [materias]);
  const h = 44 / (s.ultima - s.primeira);
  return (
    <svg className="miniSemana" viewBox="0 0 74 44" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((d) => (
        <rect key={d} className="trilho" x={(d - 1) * 15} y="0" width="14" height="44" rx="4" />
      ))}
      {s.blocos
        .filter((b) => b.dia <= 5)
        .map((b) => (
          <rect
            key={b.id}
            className={batem.has(b.materia.id) ? 'mal' : ''}
            x={(b.dia - 1) * 15 + (14 / b.colunas) * b.coluna}
            y={b.topo * h}
            width={14 / b.colunas - (b.colunas > 1 ? 0.5 : 0)}
            height={Math.max(2, b.altura * h - 1)}
            rx="2.5"
          />
        ))}
    </svg>
  );
};

interface SemanaPlanoProps {
  materias: UserMateria[];
  estados: ReadonlyMap<string, EstadoBloco>;
  /** Matéria sob o cursor na lista: aparece tracejada onde cairia. */
  previa: UserMateria | null;
  /** Muda ao trocar de versão: os blocos não caem de novo. */
  versao: string;
  largo: boolean;
  onAbrir: (id: string) => void;
}
const horasDe = (s: SemanaGrade) => Array.from({ length: Math.ceil((s.ultima - s.primeira) / 2) }, (_, i) => s.primeira + i * 2);

export const SemanaPlano: React.FC<SemanaPlanoProps> = ({ materias, estados, previa, versao, largo, onAbrir }) => {
  const semana = useMemo(() => montarSemana(materias), [materias]);
  const fantasma = useMemo(() => (previa ? montarSemana([previa]) : null), [previa]);
  const quadro = useRef<HTMLDivElement>(null);
  const antes = useRef({ versao, estados: new Map<string, EstadoBloco>() as ReadonlyMap<string, EstadoBloco> });
  const hora_ = largo ? 46 : 34;
  const y = (h: number) => (h - semana.primeira) * hora_ + 6;
  const altura = y(semana.ultima) + 6;

  useLayoutEffect(() => {
    const { versao: v, estados: e } = antes.current;
    antes.current = { versao, estados };
    const troca = v !== versao;
    let n = 0;
    quadro.current?.querySelectorAll<HTMLElement>('.bl').forEach((el) => {
      const id = el.dataset.id!;
      const agora = estados.get(id);
      if (troca) {
        anima(el, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 12 * n++ });
      } else if (!e.has(id)) {
        // A matéria cai do alto da semana e assenta no horário dela.
        anima(
          el,
          [
            { opacity: 0, transform: `translateY(${-el.offsetTop - 50}px) scale(.9,1.12)` },
            { opacity: 1, transform: 'translateY(0) scale(1.05,.93)', offset: 0.62, easing: 'ease-out' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 620, delay: 55 * n++, easing: 'cubic-bezier(.5,0,.8,.6)' }
        );
      } else if (agora === 'bate' && e.get(id) !== 'bate') {
        anima(
          el,
          [0, -5, 5, -3, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })),
          { duration: 420, delay: 420, easing: 'linear' }
        );
      } else if (e.get(id) && !agora) {
        anima(el, [{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 420, easing: MOLA });
      }
    });
  }, [estados, versao]);

  return (
    <div className="planoSemana" ref={quadro} style={{ '--cols': semana.dias.length } as React.CSSProperties}>
      <span />
      {semana.dias.map((d) => (
        <h3 key={d}>
          {maiuscula(DIAS[d].slice(0, 3))}
        </h3>
      ))}
      <div className="horas" style={{ height: altura }}>
        {horasDe(semana).map((h) => (
          <span key={h} className="num" style={{ top: y(h) + (h === semana.primeira ? 6 : 0) }}>
            {h}h
          </span>
        ))}
      </div>
      {semana.dias.map((d) => (
        <div key={d} className="col ativa vago" style={{ height: altura }}>
          {semana.blocos
            .filter((b) => b.dia === d)
            .map((b) => {
              const estado = estados.get(b.materia.id) || '';
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`bl ${estado}`}
                  data-id={b.materia.id}
                  aria-label={`${b.materia.nome}, ${hora(b.inicio)} às ${hora(b.fim)}${
                    estado === 'bate' ? ', bate o horário' : estado === 'falta' ? ', falta pré-requisito' : estado === 'depende' ? ', depende deste semestre' : ''
                  }`}
                  style={{
                    top: y(semana.primeira + b.topo),
                    height: b.altura * hora_ - 3,
                    left: `calc(3px + (100% - 6px) * ${b.coluna / b.colunas})`,
                    ...(b.colunas > 1 ? { whiteSpace: 'nowrap', paddingInline: 5 } : {}),
                    width: `calc((100% - 6px) / ${b.colunas} - ${b.colunas > 1 ? 2 : 0}px)`,
                  }}
                  onClick={() => onAbrir(b.materia.id)}
                >
                  {largo && b.colunas === 1 ? b.materia.nome : (largo || b.colunas === 1) && sigla(b.materia.nome)}
                  {largo && b.colunas === 1 && b.altura >= 2 && (
                    <small>
                      {hora(b.inicio)} às {hora(b.fim)}
                    </small>
                  )}
                  {estado && b.altura >= 1.5 && <Icone nome={estado} />}
                </button>
              );
            })}
          {fantasma?.blocos
            .filter((b) => b.dia === d)
            .map((b) => (
              <i
                key={b.id}
                className="fantasma"
                style={{ top: y(fantasma.primeira + b.topo), height: b.altura * hora_ - 3 }}
              />
            ))}
        </div>
      ))}
    </div>
  );
};
