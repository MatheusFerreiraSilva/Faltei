import React, { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { Icone } from './Icone';
import { cascata } from './movimento';

// Janelas abertas, da mais antiga à mais nova: o aviso precisa morar dentro da de cima.
let pilha: HTMLDialogElement[] = [];
const ouvintes = new Set<() => void>();
const troca = (nova: HTMLDialogElement[]) => {
  pilha = nova;
  ouvintes.forEach((f) => f());
};
const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};
export const useJanelaDeCima = () => useSyncExternalStore(assinar, () => pilha[pilha.length - 1]);

export interface JanelaProps {
  classe: string;
  rotulo?: string;
  rotuladoPor?: string;
  onFechar: () => void;
  children: React.ReactNode;
  ref?: React.Ref<HTMLDialogElement>;
}

/** `<dialog>` nativo: prende o foco, fecha no Esc e no toque fora, e devolve o foco ao sair. */
export const Janela: React.FC<JanelaProps> = ({ classe, rotulo, rotuladoPor, onFechar, children, ref }) => {
  const el = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = el.current!;
    if (!d.open) d.showModal();
    troca([...pilha, d]);
    d.querySelector<HTMLElement>('[data-foco]')?.focus({ preventScroll: true });
    return () => {
      troca(pilha.filter((x) => x !== d));
      d.close();
    };
  }, []);
  return (
    <dialog
      ref={(n) => {
        el.current = n;
        if (typeof ref === 'function') ref(n);
        else if (ref) ref.current = n;
      }}
      className={classe}
      aria-label={rotulo}
      aria-labelledby={rotuladoPor}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onFechar();
      }}
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      {children}
    </dialog>
  );
};

/** Gaveta que sobe no celular e vira janela central em telas maiores. */
export const Gaveta: React.FC<{ titulo: string; onFechar: () => void; children: React.ReactNode }> = ({
  titulo,
  onFechar,
  children,
}) => {
  const id = React.useId();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => cascata(ref.current), []);
  return (
    <Janela classe="gaveta" rotuladoPor={id} onFechar={onFechar} ref={ref}>
      <header>
        <h2 id={id} tabIndex={-1} data-foco>
          {titulo}
        </h2>
        <button type="button" className="redondo" aria-label="Fechar" onClick={onFechar}>
          <Icone nome="fecha" />
        </button>
      </header>
      {children}
    </Janela>
  );
};
