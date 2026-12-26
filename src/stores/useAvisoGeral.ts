import { useCallback, useEffect, useState } from 'react';
import { db, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from '../lib/nuvem';
import { AvisoGeral, MAX_AVISO } from '../utils/administracao';
import { SessionStore } from './useSessionStore';

/** Recado do administrador para todos: um só por vez, em `/config/aviso`. */
export function useAvisoGeral({ firebaseUser }: SessionStore) {
  const [avisoGeral, setAviso] = useState<AvisoGeral | null>(null);
  useEffect(() => {
    if (!firebaseUser) return setAviso(null);
    return onSnapshot(
      doc(db, 'config', 'aviso'),
      (s) => setAviso(s.exists() ? (s.data() as AvisoGeral) : null),
      () => setAviso(null)
    );
  }, [firebaseUser]);

  const publicarAviso = useCallback(
    async (texto: string, ate: string) => {
      const novo = { id: `a${Date.now()}`, texto: texto.trim().slice(0, MAX_AVISO), ate };
      if (!firebaseUser) return setAviso(novo);
      await setDoc(doc(db, 'config', 'aviso'), { ...novo, updatedAt: serverTimestamp() });
    },
    [firebaseUser]
  );
  const tirarAviso = useCallback(async () => {
    if (!firebaseUser) return setAviso(null);
    await deleteDoc(doc(db, 'config', 'aviso'));
  }, [firebaseUser]);
  return { avisoGeral, publicarAviso, tirarAviso };
}
