import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useJanelaDeCima } from './Janela';

interface Mensagem {
  id: number;
  texto: string;
  /** O que o botão do aviso faz: desfazer, quase sempre. */
  acao?: () => void;
  rotulo: string;
  /** Segunda linha, para ensinar algo na primeira vez. */
  dica?: string;
}
const DESFAZER = 'Desfazer';
let proximo = 1;
let mostrar: ((m: Mensagem | null) => void) | null = null;
let atual: Mensagem | null = null;

/** Aviso curto no pé da tela, com "Desfazer" por 6 segundos quando houver o que desfazer. */
export function avisar(texto: string, acao?: () => void, rotulo = DESFAZER, dica?: string) {
  atual = { id: proximo++, texto, acao, rotulo, dica };
  mostrar?.(atual);
}
export function desfazerUltimo() {
  if (atual?.rotulo === DESFAZER) agir();
}
function agir() {
  const f = atual?.acao;
  atual = null;
  mostrar?.(null);
  f?.();
}

export const Avisos: React.FC = () => {
  const [m, setM] = useState<Mensagem | null>(() => atual);
  const janela = useJanelaDeCima();
  useEffect(() => {
    mostrar = setM;
    return () => {
      mostrar = null;
    };
  }, []);
  useEffect(() => {
    if (!m) return;
    const t = setTimeout(() => {
      atual = null;
      setM(null);
    }, 6000);
    return () => clearTimeout(t);
  }, [m]);
  return createPortal(
    <div className="aviso" role="status" aria-live="polite">
      {m && (
        <div key={m.id} className={m.dica ? 'ensina' : ''}>
          <span>
            {m.texto}
            {m.dica && <small>{m.dica}</small>}
          </span>
          {m.acao && (
            <button type="button" className="texto" onClick={agir}>
              {m.rotulo}
            </button>
          )}
        </div>
      )}
    </div>,
    janela ?? document.body
  );
};
