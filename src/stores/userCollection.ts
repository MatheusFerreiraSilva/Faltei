import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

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
