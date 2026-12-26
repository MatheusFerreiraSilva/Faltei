import { useCallback, useEffect, useRef, useState } from 'react';
import { gravar } from '../lib/gravacao';
import { handleFirestoreError, OperationType } from '../lib/erros';
import { db, doc, onSnapshot, serverTimestamp, setDoc } from '../lib/nuvem';
import { Planejamento } from '../types/domain';
import { lerPlano, planoVigente } from '../utils/planejar';
import { emMs, lerReserva, mudarReserva } from '../utils/reserva';
import { patchLocalState } from './localState';
import { SessionStore } from './useSessionStore';

const ESPERA_MS = 900;
/** `aparelho`: o servidor recusou por permissão e o plano ficou guardado aqui. */
export type EstadoPlano = 'salvo' | 'salvando' | 'aparelho' | 'recusado';

/** Teste da próxima grade: um documento por pessoa, que só ela lê. Não toca em matérias nem em faltas. */
export function usePlanoStore({ authReady, firebaseUser }: SessionStore) {
  const [plano, setPlano] = useState<Planejamento | null>(null);
  const [estadoPlano, setEstado] = useState<EstadoPlano>('salvo');
  const atual = useRef<Planejamento | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mostrar = useCallback((p: Planejamento | null) => {
    atual.current = p;
    setPlano(p);
  }, []);
  const uid = firebaseUser?.uid;
  /** Enviado e ainda sem resposta: a recusa apaga a cópia do Firestore antes de avisar. */
  const enviando = useRef<Planejamento | null>(null);
  const base = useRef(0);

  const enviar = useCallback(() => {
    if (!relogio.current) return;
    clearTimeout(relogio.current);
    relogio.current = null;
    const dados = atual.current;
    if (!uid || !dados) return;
    enviando.current = dados;
    const envio = setDoc(doc(db, 'users', uid, 'config', 'planejamento'), { ...dados, updatedAt: serverTimestamp() });
    let guardado = false;
    envio.then(
      () => mudarReserva(uid, { plano: undefined }),
      () => {}
    ).finally(() => {
      if (enviando.current === dados) enviando.current = null;
    });
    gravar(envio, {
      guardar: () => {
        guardado = true;
        mudarReserva(uid, { plano: { dados, base: base.current } });
        if (atual.current === null) mostrar(dados);
        if (!relogio.current) setEstado('aparelho');
      },
    }).then(
      () => !guardado && !relogio.current && setEstado('salvo'),
      // `gravar` já mostra o aviso de falha na tela.
      () => setEstado('recusado')
    );
  }, [mostrar, uid]);

  useEffect(() => {
    if (!authReady || !uid) return;
    let tentou = false;
    const parar = onSnapshot(
      doc(db, 'users', uid, 'config', 'planejamento'),
      (snap) => {
        // Toque ainda não enviado vale mais que a versão que acabou de chegar.
        if (relogio.current || enviando.current) return;
        const servidor = snap.exists() ? lerPlano(snap.data()) : null;
        const em = emMs(snap.data()?.updatedAt);
        const { plano: guardado } = lerReserva(uid);
        const reserva = guardado && em <= guardado.base ? lerPlano(guardado.dados) : null;
        base.current = em;
        mostrar(reserva ?? servidor);
        if (!reserva) {
          if (guardado) mudarReserva(uid, { plano: undefined });
          return;
        }
        setEstado('aparelho');
        // Uma nova tentativa por abertura: quando as regras do banco forem publicadas, vai sozinho.
        if (tentou) return;
        tentou = true;
        relogio.current = setTimeout(enviar, ESPERA_MS);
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
      setEstado('salvando');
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

  return { plano, estadoPlano, hidratarPlano: mostrar, salvarPlano, mudarPlano };
}
export type PlanoStore = ReturnType<typeof usePlanoStore>;
