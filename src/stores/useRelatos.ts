import { useCallback, useEffect, useState } from 'react';
import { collection, db, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from '../lib/nuvem';
import { gravar } from '../lib/gravacao';
import { MAX_RELATO, Relato } from '../utils/relatos';
import { lerReserva, mudarReserva } from '../utils/reserva';
import { generateDocId } from './materiaFactory';
import { SessionStore } from './useSessionStore';

const mandar = (r: Relato) => setDoc(doc(db, 'relatos', r.id), { ...r, criadoEm: serverTimestamp() });

/** Erros avisados, em `/relatos`: o aluno só envia; ler, resolver e apagar é do administrador. */
export function useRelatos({ firebaseUser, isAdmin }: SessionStore, hoje: string) {
  const [relatos, setRelatos] = useState<Relato[]>([]);
  const [relatosErro, setErro] = useState(false);
  useEffect(() => {
    if (!firebaseUser || !isAdmin) return setRelatos([]);
    return onSnapshot(
      collection(db, 'relatos'),
      (s) => {
        setErro(false);
        setRelatos(s.docs.map((d) => d.data() as Relato));
      },
      () => setErro(true)
    );
  }, [firebaseUser, isAdmin]);

  // Avisos que o servidor recusou antes: tenta uma vez por abertura.
  useEffect(() => {
    if (!firebaseUser) return;
    const { uid } = firebaseUser;
    for (const r of lerReserva(uid).relatos ?? [])
      mandar(r).then(
        () => mudarReserva(uid, { relatos: lerReserva(uid).relatos?.filter((x) => x.id !== r.id) }),
        () => {}
      );
  }, [firebaseUser]);

  /** Diz se o servidor recebeu; se recusou, o aviso fica no aparelho e vai na próxima abertura. */
  const avisarErro = useCallback(
    async (r: Pick<Relato, 'tipo' | 'texto' | 'materia' | 'catalogoId' | 'semestreId'>) => {
      const novo: Relato = {
        ...r,
        id: generateDocId('e'),
        data: hoje,
        texto: r.texto.trim().slice(0, MAX_RELATO),
        materia: r.materia.slice(0, 160),
        status: 'aberto',
      };
      if (!firebaseUser) {
        setRelatos((l) => [...l, novo]);
        return true;
      }
      const { uid } = firebaseUser;
      let enviado = true;
      await gravar(mandar(novo), {
        esperaMs: 4000,
        guardar: () => {
          enviado = false;
          mudarReserva(uid, { relatos: [...(lerReserva(uid).relatos ?? []), novo] });
        },
      });
      return enviado;
    },
    [firebaseUser, hoje]
  );
  const mudar = useCallback(
    async (id: string, m: Pick<Relato, 'status' | 'resolvidoEm' | 'correcao'>) => {
      if (!firebaseUser) return setRelatos((l) => l.map((r) => (r.id === id ? { ...r, ...m } : r)));
      await updateDoc(doc(db, 'relatos', id), { ...m });
    },
    [firebaseUser]
  );
  const resolverErro = useCallback(
    (id: string, correcao: string) => mudar(id, { status: 'resolvido', resolvidoEm: hoje, correcao: correcao.trim().slice(0, MAX_RELATO) }),
    [hoje, mudar]
  );
  const reabrirErro = useCallback((id: string) => mudar(id, { status: 'aberto', resolvidoEm: '', correcao: '' }), [mudar]);
  const apagarErro = useCallback(
    async (id: string) => {
      if (!firebaseUser) return setRelatos((l) => l.filter((r) => r.id !== id));
      await deleteDoc(doc(db, 'relatos', id));
    },
    [firebaseUser]
  );
  return { relatos, relatosErro, avisarErro, resolverErro, reabrirErro, apagarErro };
}
