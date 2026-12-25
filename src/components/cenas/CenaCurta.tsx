import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Cena, comSom } from '../../utils/cenas';
import { Humor } from '../../visual/bicho';
import { Janela } from '../../visual/Janela';
import { MascoteVivo } from '../../visual/Mascote';
import { anima, ENTRA, gotas, MOLA, parado } from '../../visual/movimento';

interface Roteiro {
  dura: number;
  humores: [Humor, Humor];
  numero: string;
  unidade?: string;
  titulo: string;
  apoio: string;
}
function roteiro(c: Cena): Roteiro {
  switch (c.tipo) {
    case 'critica':
    case 'limite': {
      const { numero, unidade, frase } = c.situacao;
      return { dura: 2600, humores: ['folga', 'critico'], numero, unidade: unidade === 'h' ? 'h' : '', titulo: frase, apoio: c.nome };
    }
    case 'grade': {
      const n = c.nomes.length;
      return { dura: 3000, humores: ['folga', 'sem_aula'], numero: String(n), titulo: n === 1 ? 'matéria na sua grade' : 'matérias na sua grade', apoio: 'O limite de cada uma já está calculado' };
    }
    case 'novo':
      return { dura: 3000, humores: ['programado', 'sem_aula'], numero: c.semestre, titulo: 'Saldo cheio de novo', apoio: 'O semestre passado continua guardado em Ajustes' };
    case 'fim':
      return {
        dura: 5000,
        humores: ['folga', 'programado'],
        numero: c.semestre,
        titulo: c.dentro === c.total ? 'Você terminou dentro do limite em tudo' : `Dentro do limite em ${c.dentro} de ${c.total} matérias`,
        apoio: 'Pelas faltas que você registrou',
      };
  }
}

/** Cena curta de tela cheia. Qualquer toque, tecla ou "Voltar" pula; "Desfazer" continua à mão. */
const CenaCurta: React.FC<{ cena: Cena; onFim: () => void }> = ({ cena, onFim }) => {
  const janela = useRef<HTMLDialogElement>(null);
  const saindo = useRef(false);
  const r = roteiro(cena);
  const [humor, setHumor] = useState<Humor>(() => r.humores[parado() ? 1 : 0]);
  const sair = useCallback(() => {
    if (saindo.current) return;
    saindo.current = true;
    if (parado() || !janela.current) return onFim();
    janela.current.animate([{ transform: 'none' }, { transform: 'translateY(-100%)' }], {
      duration: 420,
      easing: 'cubic-bezier(.7,0,.84,0)',
      fill: 'forwards',
    }).onfinish = onFim;
  }, [onFim]);
  const sairRef = useRef(sair);
  sairRef.current = sair;

  useLayoutEffect(() => {
    const x = janela.current!;
    const q = (s: string) => x.querySelector(s);
    const b = document.querySelector('.boiaCaixa')?.getBoundingClientRect();
    const [px, py] = b ? [b.x + b.width / 2, b.y + b.height / 2] : [innerWidth / 2, innerHeight / 3];
    anima(x, [{ clipPath: `circle(0 at ${px}px ${py}px)` }, { clipPath: `circle(150vmax at ${px}px ${py}px)` }], {
      duration: 560,
      easing: 'cubic-bezier(.5,0,.2,1)',
    });
    anima(q('b'), [{ opacity: 0, transform: 'scale(2.2)', filter: 'blur(14px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 620, delay: 260 });
    x.querySelectorAll('h2,p').forEach((e, i) =>
      anima(e, [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 620 + i * 90 })
    );
    const bicho = q('.bicho');
    const mar = q('.mar');
    if (cena.tipo === 'grade') {
      // Ele atravessa a tela e cada matéria fica no rastro.
      anima(bicho, [{ transform: 'translate(calc(-50% + 70vw),0) rotate(5deg)' }, { transform: 'translate(-50%,0)' }], { duration: 1500, delay: 200, easing: 'cubic-bezier(.3,0,.2,1)' });
      x.querySelectorAll('li').forEach((e, i) =>
        anima(e, [{ opacity: 0, transform: 'translate(40px,60px) scale(.5)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 620 + i * 110, easing: MOLA })
      );
    } else if (cena.tipo === 'novo') {
      anima(mar, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 1700, delay: 250, easing: ENTRA });
      anima(bicho, [{ transform: 'translate(-50%,40dvh)' }, { transform: 'translate(-50%,0)' }], { duration: 1700, delay: 250, easing: MOLA });
    } else {
      anima(bicho, [{ transform: 'translate(-50%,60%) scale(.7)' }, { transform: 'translate(-50%,0)' }], { duration: 800, delay: 180, easing: MOLA });
      if (cena.tipo === 'limite') anima(mar, [{ transform: 'translateY(-26dvh)' }, { transform: 'translateY(35%)' }], { duration: 1300, delay: 250, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' });
    }
    const horas = [setTimeout(() => setHumor(r.humores[1]), cena.tipo === 'fim' ? 1500 : cena.tipo === 'grade' ? 1500 : 520)];
    if (cena.tipo === 'fim' && !parado())
      horas.push(
        setTimeout(() => {
          const c = bicho!.getBoundingClientRect();
          gotas(c.x + c.width / 2, c.bottom - c.height * 0.2, 18, 170);
          anima(bicho, [{ transform: 'translate(-50%,0)' }, { transform: 'translate(-50%,-12%)', offset: 0.3 }, { transform: 'translate(-50%,130%)' }], { duration: 900, easing: 'ease-in', fill: 'forwards' });
        }, 3400)
      );
    horas.push(setTimeout(() => sairRef.current(), parado() ? 5000 : r.dura));
    if (comSom()) void import('../../visual/sons').then((m) => m.tocarSom(cena.tipo)).catch(() => {});
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' && !(e.target as HTMLElement).closest('.aviso')) sairRef.current();
    };
    window.addEventListener('keydown', tecla);
    return () => {
      horas.forEach(clearTimeout);
      window.removeEventListener('keydown', tecla);
    };
    // A cena é montada uma vez e desmontada ao terminar.
  }, []);

  return (
    <Janela classe={`cena c-${cena.tipo}`} rotulo={r.titulo} onFechar={sair} ref={janela}>
      <div className="palco" onPointerDown={sair}>
        <div>
          <b className={`num ${r.numero.length > 3 ? 'longo' : ''}`}>
            {r.numero}
            {r.unidade && <span className="uni">{r.unidade}</span>}
          </b>
          <h2 tabIndex={-1} data-foco>
            {r.titulo}
          </h2>
          <p>{r.apoio}</p>
          {cena.tipo === 'grade' && (
            <ul>
              {cena.nomes.slice(0, 6).map((n) => (
                <li key={n}>{n}</li>
              ))}
              {cena.nomes.length > 6 && <li>e mais {cena.nomes.length - 6}</li>}
            </ul>
          )}
        </div>
        <MascoteVivo humor={humor} />
        <span className="mar" />
      </div>
    </Janela>
  );
};
export default CenaCurta;
