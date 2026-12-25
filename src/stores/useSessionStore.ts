import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ADMIN_EMAIL, handleFirestoreError, OperationType } from '../lib/erros';
import {
  carregarNuvem,
  auth,
  db,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  updateFirebaseDisplayName,
} from '../lib/nuvem';
import { PeriodoId, ThemeMode, UserProfile } from '../types/domain';
import { sanitizeAuthorDisplayName } from '../utils/disciplinaKey';
import {
  applyThemeToDocument,
  getStoredThemeMode,
  isValidThemeMode,
  persistThemeMode,
} from '../utils/theme';
import { apagarCopia } from './copiaLocal';
import { LocalStateSnapshot, patchLocalState } from './localState';
import { seedSharedCatalogIfNeeded } from './seedCatalog';

/** Conta, perfil, modo local e tema. */
export function useSessionStore() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [previewMode, setPreviewMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('autostart') === '1';
    }
    return false;
  });
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => getStoredThemeMode());

  // Theme application & system preference listener
  useEffect(() => {
    applyThemeToDocument(themeMode);
    if (themeMode !== 'system' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeToDocument('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [themeMode]);

  // Auth listener
  useEffect(() => {
    let cancelado = false;
    let parar = () => {};
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const abrir = () => {
      carregarNuvem().then(
        () => {
          if (cancelado) return;
          parar = auth.onAuthStateChanged((u) => {
            setFirebaseUser(u);
            setAuthReady(true);
            if (u) setPreviewMode(false);
            else apagarCopia();
          });
        },
        () => {
          if (!cancelado) relogio = setTimeout(abrir, 3000);
        }
      );
    };
    abrir();
    return () => {
      cancelado = true;
      clearTimeout(relogio);
      parar();
    };
  }, []);

  // Perfil em tempo real entre abas e aparelhos
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    let cancelled = false;
    const userRef = doc(db, 'users', firebaseUser.uid);
    const isExclusiveAdmin = Boolean(
      firebaseUser.emailVerified && firebaseUser.email === ADMIN_EMAIL
    );
    const effectiveRole: 'admin' | 'student' = isExclusiveAdmin ? 'admin' : 'student';

    const ensureProfile = async () => {
      try {
        const snap = await getDoc(userRef);
        const fallbackName = sanitizeAuthorDisplayName(
          firebaseUser.displayName,
          firebaseUser.email
        );

        if (!snap.exists()) {
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            email: (firebaseUser.email || '').slice(0, 200),
            displayName: fallbackName.slice(0, 120),
            role: effectiveRole,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const existingData = snap.data() as UserProfile;
          const nextEmail = (firebaseUser.email || existingData.email || '').slice(0, 200);
          if (nextEmail && existingData.email !== nextEmail) {
            await updateDoc(userRef, {
              email: nextEmail,
              updatedAt: serverTimestamp(),
            });
          }
        }
        await seedSharedCatalogIfNeeded(firebaseUser, isExclusiveAdmin);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
      }
    };
    void ensureProfile();

    // Real-time profile sync across tabs and devices
    const unsubProfile = onSnapshot(
      userRef,
      (snap) => {
        if (cancelled || !snap.exists()) return;
        const profile = snap.data() as UserProfile;
        if (isValidThemeMode(profile.tema)) {
          setThemeModeState(profile.tema);
          persistThemeMode(profile.tema);
          applyThemeToDocument(profile.tema);
        }
        setUserProfile({
          ...profile,
          email: firebaseUser.email || profile.email || '',
          displayName: sanitizeAuthorDisplayName(
            profile.displayName || firebaseUser.displayName,
            firebaseUser.email || profile.email
          ),
          role: effectiveRole,
        });
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
      }
    );

    return () => {
      cancelled = true;
      unsubProfile();
    };
  }, [authReady, firebaseUser]);

  const hydrateProfile = useCallback((snapshot: LocalStateSnapshot | null) => {
    if (!snapshot) {
      setUserProfile(null);
      return;
    }
    setUserProfile({
      uid: 'local_preview',
      email: 'Preview local (sem e-mail)',
      displayName: snapshot.displayName || 'Estudante',
      role: 'student',
      periodoAtual: snapshot.periodoAtual,
      percentualPadrao: snapshot.percentualPadrao || 25,
    });
  }, []);

  const enterPreviewMode = useCallback(() => setPreviewMode(true), []);
  const exitPreviewMode = useCallback(() => setPreviewMode(false), []);

  const updateUserPreferences = useCallback(
    async (updates: {
      displayName?: string;
      periodoAtual?: PeriodoId;
      percentualPadrao?: number;
      tema?: ThemeMode;
    }): Promise<string> => {
      const nextDisplayName =
        updates.displayName !== undefined
          ? sanitizeAuthorDisplayName(updates.displayName, firebaseUser?.email)
          : userProfile?.displayName || 'Estudante';
      const nextPeriodo = updates.periodoAtual ?? userProfile?.periodoAtual;
      const nextPercentual =
        updates.percentualPadrao !== undefined
          ? Math.max(1, Math.min(99, Math.round(updates.percentualPadrao)))
          : userProfile?.percentualPadrao ?? 25;
      const nextTema = isValidThemeMode(updates.tema)
        ? updates.tema
        : userProfile?.tema ?? themeMode;

      if (isValidThemeMode(updates.tema)) {
        setThemeModeState(updates.tema);
        persistThemeMode(updates.tema);
        applyThemeToDocument(updates.tema);
      }

      if (!firebaseUser) {
        setUserProfile((prev) => ({
          uid: prev?.uid || 'local_preview',
          email: prev?.email || 'Preview local (sem e-mail)',
          displayName: nextDisplayName,
          role: 'student',
          ...(nextPeriodo ? { periodoAtual: nextPeriodo } : {}),
          percentualPadrao: nextPercentual,
          tema: nextTema,
        }));
        patchLocalState({
          displayName: nextDisplayName,
          periodoAtual: nextPeriodo,
          percentualPadrao: nextPercentual,
        });
        return nextDisplayName;
      }

      const path = `users/${firebaseUser.uid}`;
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          displayName: nextDisplayName.slice(0, 120),
          email: (firebaseUser.email || userProfile?.email || '').slice(0, 200),
          ...(nextPeriodo ? { periodoAtual: nextPeriodo } : {}),
          percentualPadrao: nextPercentual,
          tema: nextTema,
          updatedAt: serverTimestamp(),
        });
        await updateFirebaseDisplayName(nextDisplayName);
        return nextDisplayName;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [firebaseUser, themeMode, userProfile]
  );

  const setThemeMode = useCallback(
    async (mode: ThemeMode) => {
      setThemeModeState(mode);
      persistThemeMode(mode);
      applyThemeToDocument(mode);
      if (firebaseUser) {
        try {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            tema: mode,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.warn('Theme cloud sync skipped:', err);
        }
      }
    },
    [firebaseUser]
  );

  const isAdmin = Boolean(
    firebaseUser?.emailVerified && firebaseUser?.email === ADMIN_EMAIL
  );

  return {
    authReady,
    firebaseUser,
    uid: firebaseUser?.uid || 'local_preview',
    userProfile,
    setUserProfile,
    isAdmin,
    previewMode,
    enterPreviewMode,
    exitPreviewMode,
    themeMode,
    setThemeMode,
    updateUserPreferences,
    hydrateProfile,
  };
}

export type SessionStore = ReturnType<typeof useSessionStore>;
