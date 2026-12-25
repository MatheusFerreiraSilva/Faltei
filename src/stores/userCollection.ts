import { handleFirestoreError, OperationType } from '../lib/erros';
import { collection, db, onSnapshot, query, where } from '../lib/nuvem';

/** Escuta em tempo real uma coleção privada do usuário. */
export function subscribeUserCollection<T>(
  uid: string,
  name: 'materias' | 'faltas' | 'eventos',
  onData: (items: T[]) => void
): () => void {
  const path = `users/${uid}/${name}`;
  return onSnapshot(
    query(collection(db, path), where('userId', '==', uid)),
    (snap) => onData(snap.docs.map((d) => d.data() as T)),
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
