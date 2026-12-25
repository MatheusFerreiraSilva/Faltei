import { useCallback, useEffect, useRef, useState } from 'react';
import { gravar } from '../lib/gravacao';
import { handleFirestoreError, OperationType } from '../lib/erros';
import { db, doc, onSnapshot, serverTimestamp, setDoc } from '../lib/nuvem';
import { Planejamento } from '../types/domain';
import { lerPlano, planoVigente } from '../utils/planejar';
import { patchLocalState } from './localState';
import { SessionStore } from './useSessionStore';

const ESPERA_MS = 900;

/** Teste da próxima grade: um documento por pessoa, que só ela lê. Não toca em matérias nem em faltas. */
export function usePlanoStore({ authReady, firebaseUser }: SessionStore) {
  const [plano, setPlano] = useState<Planejamento | null>(null);
  const atual = useRef<Planejamento | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mostrar = useCallback((p: Planejamento | null) => {
    atual.current = p;
    setPlano(p);
  }, []);
  const uid = firebaseUser?.uid;

  const enviar = useCallback(() => {
    if (!relogio.current) return;
    clearTimeout(relogio.current);
    relogio.current = null;
    if (!uid || !atual.current) return;
    gravar(
      setDoc(doc(db, 'users', uid, 'config', 'planejamento'), { ...atual.current, updatedAt: serverTimestamp() })
    ).catch(() => {
      // `gravar` já mostra o aviso de falha na tela.
    });
  }, [uid]);

  useEffect(() => {
    if (!authReady || !uid) return;
    const parar = onSnapshot(
      doc(db, 'users', uid, 'config', 'planejamento'),
      (snap) => {
        // Toque ainda não enviado vale mais que a versão que acabou de chegar.
        if (!relogio.current) mostrar(snap.exists() ? lerPlano(snap.data()) : null);
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}/config/planejamento`)
    );
    window.addEventListener('pagehide', enviar);
    document.addEventListener('visibilitychange', enviar);
    return () => {
      enviar();
      parar();
      window.removeEventListener('pagehide', enviar);
      document.removeEventListener('visibilitychange', enviar);
    };
  }, [authReady, enviar, mostrar, uid]);

  const salvarPlano = useCallback(
    (novo: Planejamento) => {
      mostrar(novo);
      if (!uid) return patchLocalState({ planejamento: novo });
      // Vários toques seguidos viram uma gravação só.
      if (relogio.current) clearTimeout(relogio.current);
      relogio.current = setTimeout(enviar, ESPERA_MS);
    },
    [enviar, mostrar, uid]
  );
  const mudarPlano = useCallback(
    (semestreAtual: string, mudar: (p: Planejamento) => Planejamento) =>
      salvarPlano(mudar(planoVigente(atual.current, semestreAtual))),
    [salvarPlano]
  );

  return { plano, hidratarPlano: mostrar, salvarPlano, mudarPlano };
}
export type PlanoStore = ReturnType<typeof usePlanoStore>;
