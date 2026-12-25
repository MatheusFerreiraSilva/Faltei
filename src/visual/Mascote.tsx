import React, { useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import corpo from './mascote.webp';
import { Bicho, CENTROS, Humor, OLHOS } from './bicho';
import { useParado } from './movimento';

/** Repete `quadro` enquanto a tela está visível. O segundo argumento é o número de passos de 1/240 s. */
export function useLaco(quadro: (t: number, passos: number) => void, ativo = true) {
  const parado = useParado();
  const ref = useRef(quadro);
  ref.current = quadro;
  useEffect(() => {
    if (parado || !ativo) return;
    let id = 0;
    let antes = 0;
    let sobra = 0;
    const laco = (ms: number) => {
      sobra += antes ? Math.min(0.05, (ms - antes) / 1000) : 0;
      antes = ms;
      const passos = Math.floor(sobra * 240);
      sobra -= passos / 240;
      ref.current(ms / 1000, passos);
      id = requestAnimationFrame(laco);
    };
    id = requestAnimationFrame(laco);
    return () => cancelAnimationFrame(id);
  }, [ativo, parado]);
  return parado;
}

/** Mascote vivo: segue o dedo, pisca, pula e troca de humor. */
export const MascoteVivo: React.FC<{
  humor: Humor;
  className?: string;
  ref?: React.Ref<Bicho | null>;
  /** Quando outro laço já anima a cena, ele chama `passo` e `quadro` por conta própria. */
  externo?: boolean;
}> = ({ humor, className = '', ref, externo = false }) => {
  const corpoRef = useRef<HTMLDivElement>(null);
  const rostoRef = useRef<SVGGElement>(null);
  const bicho = useRef<Bicho | null>(null);
  const inicial = useRef(humor);

  useLayoutEffect(() => {
    bicho.current ??= new Bicho(corpoRef.current!, rostoRef.current!, inicial.current);
  }, []);
  useImperativeHandle(ref, () => bicho.current!, []);
  const parado = useLaco((t, passos) => {
    for (let i = 0; i < passos; i += 1) bicho.current?.passo(1 / 240);
    bicho.current?.quadro(t);
  }, !externo);
  useEffect(() => {
    if (parado) bicho.current?.assenta();
  }, [parado]);
  useEffect(() => bicho.current?.humor(humor), [humor]);

  return (
    <div className={`bicho ${className}`} aria-hidden="true">
      <div ref={corpoRef}>
        <img src={corpo} alt="" />
        <svg viewBox="0 0 1255 1508">
          <g ref={rostoRef} fill="none" stroke="#fff" strokeLinecap="round">
            <path />
            <path />
          </g>
        </svg>
      </div>
    </div>
  );
};

/** Mascote parado, para cartões, telas vazias e carregamento. */
export const Mascote: React.FC<{ humor: Humor; className?: string }> = ({ humor, className = 'mascote' }) => (
  <svg className={className} viewBox="0 0 1255 1508" aria-hidden="true">
    <image href={corpo} width="1255" height="1508" />
    <g fill="none" stroke="#fff" strokeLinecap="round">
      {OLHOS[humor].map((v, k) => (
        <path
          key={k}
          strokeWidth={v[6]}
          d={`M${CENTROS[k][0] + v[0]} ${CENTROS[k][1] + v[1]}Q${CENTROS[k][0] + v[2]} ${CENTROS[k][1] + v[3]} ${CENTROS[k][0] + v[4]} ${CENTROS[k][1] + v[5] + 0.1}`}
        />
      ))}
    </g>
  </svg>
);
