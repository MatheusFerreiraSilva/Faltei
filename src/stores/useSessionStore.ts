import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { handleFirestoreError, OperationType } from '../lib/erros';
import {
  carregarNuvem,
  auth,
  db,
  doc,
  getDoc,
  onSnapshot,
  recarregarConta,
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
import { aceitouAqui, Bloqueio, bloqueioDaConta, ehUnirio, guardarAceite, VERSAO_TERMOS } from '../utils/acesso';
import { apagarCopia, lerCopia } from './copiaLocal';
import { lembrarSemConta, usaSemConta } from '../utils/semConta';
import { LocalStateSnapshot, patchLocalState, readLocalState } from './localState';
import { seedSharedCatalogIfNeeded } from './seedCatalog';

/** O administrador é um registro em `/admins/{uid}`, criado pelo dono no console do Firebase. */
async function ehAdmin(u: User): Promise<boolean> {
  try {
    return (await getDoc(doc(db, 'admins', u.uid))).exists();
  } catch {
    // Sem internet, ou regras antigas ainda publicadas: quem já usava neste aparelho continua.
    return !ehUnirio(u.email) && lerCopia()?.uid === u.uid;
  }
}
async function aceitouTermos(u: User): Promise<boolean> {
  if (aceitouAqui(u.uid)) return true;
  try {
    const perfil = await getDoc(doc(db, 'users', u.uid));
    if (perfil.data()?.termosVersao !== VERSAO_TERMOS) return false;
    guardarAceite(u.uid);
    return true;
  } catch {
    return false;
  }
}

/** Conta, perfil, modo local e tema. */
export function useSessionStore() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  /** Conta conectada que ainda não pode entrar, e por quê. */
  const [barrada, setBarrada] = useState<{ email: string; motivo: Bloqueio } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [previewMode, setPreviewMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return true;
      return usaSemConta(() => {
        const local = readLocalState();
        return !lerCopia() && !local?.migratedToCloudUid && (local?.materias?.length ?? 0) > 0;
      });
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

  const vez = useRef(0);
  const avaliar = useCallback(async (u: User | null) => {
    const minha = ++vez.current;
    if (!u) {
      setFirebaseUser(null);
      setBarrada(null);
      setIsAdmin(false);
      setAuthReady(true);
      apagarCopia();
      return;
    }
    const aluno = ehUnirio(u.email);
    // Conta da UNIRIO é sempre de aluno. Só a conta do dono, com registro no banco, administra.
    const admin = aluno ? false : await ehAdmin(u);
    const aceitou = aluno || admin ? await aceitouTermos(u) : false;
    if (minha !== vez.current) return;
    const motivo = bloqueioDaConta({ email: u.email, confirmado: u.emailVerified, admin, aceitou });
    setIsAdmin(admin && u.emailVerified);
    setBarrada(motivo ? { email: u.email ?? '', motivo } : null);
    setFirebaseUser(motivo ? null : u);
    lembrarSemConta(false);
    setPreviewMode(false);
    setAuthReady(true);
  }, []);
  const aceitarTermos = useCallback(() => {
    const u = auth.currentUser;
    if (!u) return;
    guardarAceite(u.uid);
    void avaliar(u);
  }, [avaliar]);
  const conferirConfirmacao = useCallback(async () => {
    const u = await recarregarConta();
    await avaliar(u);
    return Boolean(u?.emailVerified);
  }, [avaliar]);

  // Auth listener
  useEffect(() => {
    let cancelado = false;
    let parar = () => {};
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const abrir = () => {
      carregarNuvem().then(
        () => {
          if (cancelado) return;
          parar = auth.onAuthStateChanged((u) => void avaliar(u));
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
  }, [avaliar]);

  // Perfil em tempo real entre abas e aparelhos
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    let cancelled = false;
    const userRef = doc(db, 'users', firebaseUser.uid);
    const effectiveRole: 'admin' | 'student' = isAdmin ? 'admin' : 'student';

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
        if (snap.data()?.termosVersao !== VERSAO_TERMOS) {
          // Regras antigas ainda publicadas recusam o campo: o aceite fica no aparelho e tenta na próxima vez.
          await updateDoc(userRef, {
            termosVersao: VERSAO_TERMOS,
            termosEm: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
        await seedSharedCatalogIfNeeded(firebaseUser, isAdmin);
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
  }, [authReady, firebaseUser, isAdmin]);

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

  const enterPreviewMode = useCallback(() => {
    lembrarSemConta(true);
    setPreviewMode(true);
  }, []);
  const exitPreviewMode = useCallback(() => {
    lembrarSemConta(false);
    setPreviewMode(false);
  }, []);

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

  return {
    authReady,
    firebaseUser,
    barrada,
    aceitarTermos,
    conferirConfirmacao,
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
