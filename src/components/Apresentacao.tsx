import React, { useEffect, useRef } from 'react';
import { marcarVista } from '../utils/apresentacao';
import { Janela } from '../visual/Janela';
import { anima } from '../visual/movimento';

/** A cena de 10 segundos vive em arquivo próprio e só baixa quando vai tocar. */
const Apresentacao: React.FC<{ onFim: () => void }> = ({ onFim }) => {
  const janela = useRef<HTMLDialogElement>(null);
  const fim = useRef(onFim);
  fim.current = onFim;
  const saindo = useRef(false);
  const sair = () => {
    if (saindo.current) return;
    saindo.current = true;
    marcarVista();
    const a = anima(janela.current, [{ opacity: 1 }, { opacity: 0, transform: 'scale(1.04)' }], {
      duration: 320,
      fill: 'forwards',
    });
    if (a) a.onfinish = () => fim.current();
    else fim.current();
  };
  const sairRef = useRef(sair);
  sairRef.current = sair;
  useEffect(() => {
    // Se a cena não abrir (sem internet na primeira vez), o app não fica preso atrás dela.
    const espera = setTimeout(() => sairRef.current(), 5000);
    const ouvir = (e: MessageEvent) => {
      if (e.origin !== location.origin) return;
      if (e.data === 'faltei-pronto') clearTimeout(espera);
      if (e.data === 'faltei-fim') sairRef.current();
    };
    window.addEventListener('message', ouvir);
    return () => {
      clearTimeout(espera);
      window.removeEventListener('message', ouvir);
    };
  }, []);
  return (
    <Janela classe="abertura" rotulo="Apresentação do Faltei" onFechar={sair} ref={janela}>
      <iframe src="/apresentacao/index.html" title="Apresentação do Faltei" allow="autoplay" />
    </Janela>
  );
};
export default Apresentacao;
