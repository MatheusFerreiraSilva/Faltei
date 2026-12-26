import React, { useState } from 'react';
import { useApp } from '../../contexto';
import { avisoVale } from '../../utils/administracao';

const CHAVE = 'faltei_recado_lido';
const lido = () => {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
};

/** Recado do administrador. Some quando a pessoa toca em "Entendi" ou quando vence. */
export const RecadoGeral: React.FC = () => {
  const { avisoGeral: a, todayStr } = useApp().store;
  const [visto, setVisto] = useState(lido);
  if (!avisoVale(a, todayStr) || visto === a.id) return null;
  return (
    <section className="recado" aria-label="Recado do Faltei">
      <p>{a.texto}</p>
      <button
        type="button"
        className="texto"
        onClick={() => {
          try {
            localStorage.setItem(CHAVE, a.id);
          } catch {
            // Sem armazenamento, volta na próxima abertura.
          }
          setVisto(a.id);
        }}
      >
        Entendi
      </button>
    </section>
  );
};
