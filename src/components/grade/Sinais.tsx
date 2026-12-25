import React from 'react';
import { Sinal } from '../../utils/planejar';
import { Icone } from '../../visual/Icone';

/** Na lista, vários choques viram uma linha só; o detalhe mostra todos. */
function resumir(sinais: Sinal[]): Sinal[] {
  const batem = sinais.filter((s) => s.tipo === 'bate');
  if (batem.length < 2) return sinais;
  const primeiro = { ...batem[0], texto: `${batem[0].texto.split(',')[0]} e mais ${batem.length - 1}` };
  return [primeiro, ...sinais.filter((s) => s.tipo !== 'bate')];
}

/** Todo sinal tem ícone e texto: a cor nunca fala sozinha. */
export const Sinais: React.FC<{ sinais: Sinal[]; curto?: boolean }> = ({ sinais, curto }) => (
  <>
    {(curto ? resumir(sinais) : sinais).map((s) => (
      <span key={s.tipo + s.texto} className={`sinal ${s.tipo}`}>
        <Icone nome={s.tipo} />
        {s.texto}
      </span>
    ))}
  </>
);
