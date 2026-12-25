import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Situacao } from '../../utils/situacao';
import { Humor } from '../../visual/bicho';
import { MascoteVivo } from '../../visual/Mascote';
import { anima, MOLA, parado } from '../../visual/movimento';

const CHAVE = 'faltei_cena_critica';
/** A cena toca uma vez por matéria neste aparelho. */
export function podeTocarCena(materiaId: string): boolean {
  if (parado()) return false;
  try {
    const vistas: string[] = JSON.parse(localStorage.getItem(CHAVE) || '[]');
    if (vistas.includes(materiaId)) return false;
    localStorage.setItem(CHAVE, JSON.stringify([...vistas, materiaId].slice(-60)));
  } catch {
    return false;
  }
  return true;
}

/** 2,6 s quando a matéria fica crítica. A falta já está gravada, e qualquer toque pula. */
export const CenaCritica: React.FC<{ situacao: Situacao; nome: string; onFim: () => void }> = ({
  situacao,
  nome,
  onFim,
}) => {
  const raiz = useRef<HTMLDivElement>(null);
  const saindo = useRef(false);
  const [humor, setHumor] = useState<Humor>('folga');
  const sair = useCallback(() => {
    if (saindo.current) return;
    saindo.current = true;
    if (parado() || !raiz.current) return onFim();
    raiz.current.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], {
      duration: 420,
      easing: 'cubic-bezier(.7,0,.84,0)',
      fill: 'forwards',
    }).onfinish = onFim;
  }, [onFim]);
  const sairRef = useRef(sair);
  sairRef.current = sair;

  useLayoutEffect(() => {
    const x = raiz.current!;
    const b = document.querySelector('.boiaCaixa')?.getBoundingClientRect();
    const [px, py] = b ? [b.x + b.width / 2, b.y + b.height / 2] : [innerWidth / 2, innerHeight / 3];
    anima(x, [{ clipPath: `circle(0 at ${px}px ${py}px)` }, { clipPath: `circle(150vmax at ${px}px ${py}px)` }], {
      duration: 560,
      easing: 'cubic-bezier(.5,0,.2,1)',
    });
    anima(x.querySelector('b'), [{ opacity: 0, transform: 'scale(2.2)', filter: 'blur(14px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 620, delay: 260 });
    x.querySelectorAll('h2,p').forEach((e, i) =>
      anima(e, [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 620 + i * 90 })
    );
    anima(x.querySelector('.bicho'), [{ transform: 'translate(-50%,60%) scale(.7)' }, { transform: 'translate(-50%,0)' }], { duration: 800, delay: 180, easing: MOLA });
    const susto = setTimeout(() => setHumor('critico'), 520);
    const fim = setTimeout(() => sairRef.current(), 2600);
    const tecla = () => sairRef.current();
    window.addEventListener('keydown', tecla);
    return () => {
      clearTimeout(susto);
      clearTimeout(fim);
      window.removeEventListener('keydown', tecla);
    };
  }, []);

  return createPortal(
    <div className="cena" role="alert" ref={raiz} onPointerDown={sair}>
      <div>
        <b className="num">
          {situacao.numero}
          {situacao.unidade === 'h' && <span className="uni">h</span>}
        </b>
        <h2>{situacao.frase}</h2>
        <p>{nome}</p>
      </div>
      <MascoteVivo humor={humor} />
      <span className="mar" />
    </div>,
    document.body
  );
};
