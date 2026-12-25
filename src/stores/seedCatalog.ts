import { User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import { CATALOGO_2026_2, SEMESTRE_2026_2 } from '../data/seed2026_2';
import { db } from '../lib/firebase';
import { CatalogoDisciplina } from '../types/domain';
import { isStale2026Catalog } from '../utils/catalogMatcher';

let seededOnce = false;

/** Publica semestre e catálogo iniciais quando o admin entra e eles faltam ou estão obsoletos. */
export async function seedSharedCatalogIfNeeded(user: User, isUserAdmin: boolean): Promise<void> {
  if (!isUserAdmin || seededOnce) return;
  seededOnce = true;
  try {
    const configRef = doc(db, 'config', 'semestre_atual');
    const existing = await getDoc(configRef);
    const catSnap = await getDocs(collection(db, 'catalogo_disciplinas'));
    const existingDocs = catSnap.docs.map((d) => d.data() as CatalogoDisciplina);
    const targetIds = new Set(CATALOGO_2026_2.map((c) => c.id));

    const needsInitialSeed = !existing.exists() || catSnap.empty;
    const isStale2026Seed =
      existing.exists() &&
      existing.data()?.id === '2026.2' &&
      (existingDocs.length !== targetIds.size || isStale2026Catalog(existingDocs));

    if (needsInitialSeed || isStale2026Seed) {
      await setDoc(configRef, {
        id: SEMESTRE_2026_2.id,
        nome: SEMESTRE_2026_2.nome,
        dataInicio: SEMESTRE_2026_2.dataInicio,
        dataFim: SEMESTRE_2026_2.dataFim,
        feriados: SEMESTRE_2026_2.feriados,
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });

      const obsoleteDocs = catSnap.docs.filter((d) => !targetIds.has(d.id));
      for (let i = 0; i < obsoleteDocs.length; i += 400) {
        const batch = writeBatch(db);
        for (const oldDoc of obsoleteDocs.slice(i, i + 400)) {
          batch.delete(oldDoc.ref);
        }
        await batch.commit();
      }

      for (let i = 0; i < CATALOGO_2026_2.length; i += 400) {
        const batch = writeBatch(db);
        const chunk = CATALOGO_2026_2.slice(i, i + 400);
        for (const item of chunk) {
          batch.set(doc(db, 'catalogo_disciplinas', item.id), {
            ...item,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
    }
  } catch (err) {
    console.warn('Auto-seed catalog skipped:', err);
  }
}
