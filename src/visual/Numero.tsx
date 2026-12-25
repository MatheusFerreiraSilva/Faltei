import React, { useLayoutEffect, useRef } from 'react';
import { anima, parado } from './movimento';

const ALGARISMOS = [...'0123456789'];

/** Número em que só rola o algarismo que muda. */
export const Numero: React.FC<{ texto: string; unidade?: string; ref?: React.Ref<HTMLHeadingElement> }> = ({
  texto,
  unidade = '',
  ref,
}) => {
  const caixa = useRef<HTMLSpanElement>(null);
  const palavra = !/\d/.test(texto);
  useLayoutEffect(() => {
    if (parado()) return;
    caixa.current?.querySelectorAll<HTMLElement>('.rolo>span').forEach((e, i) =>
      anima(e, [{ transform: 'translateY(0)' }, { transform: e.style.transform }], {
        duration: 1100,
        delay: 80 + i * 90,
      })
    );
  }, [palavra]);
  if (palavra)
    return (
      <h1 ref={ref} className="palavra">
        {texto}
      </h1>
    );
  return (
    <h1 ref={ref} aria-label={`${texto} ${unidade === 'h' ? (texto === '1' ? 'hora' : 'horas') : unidade}`}>
      <span ref={caixa} style={{ display: 'contents' }}>
        {[...texto].map((c, i) =>
          /\d/.test(c) ? (
            <span key={texto.length - i} className="rolo" aria-hidden="true">
              <span style={{ transform: `translateY(-${c}em)` }}>
                {ALGARISMOS.map((n) => (
                  <b key={n}>{n}</b>
                ))}
              </span>
            </span>
          ) : (
            <span key={texto.length - i} aria-hidden="true">
              {c}
            </span>
          )
        )}
      </span>
      <span className="uni" aria-hidden="true">
        {unidade}
      </span>
    </h1>
  );
};
