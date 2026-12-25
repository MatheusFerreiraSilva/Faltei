import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  updateProfile,
  signOut,
} from 'firebase/auth';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import {
  clearIndexedDbPersistence,
  collection,
  doc,
  getDocs,
  query,
  terminate,
  where,
  writeBatch,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { DOMINIO } from '../utils/acesso';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Barra uso automático do banco. Liga quando o dono criar a chave no console.
if (import.meta.env.VITE_RECAPTCHA_KEY) {
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(import.meta.env.VITE_RECAPTCHA_KEY),
    isTokenAutoRefreshEnabled: true,
  });
}

let firestoreInstance: Firestore;
try {
  firestoreInstance = initializeFirestore(
    app,
    {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch {
  firestoreInstance = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = firestoreInstance;
export const auth = getAuth(app);

// Repassadas por `nuvem.ts`; importar daqui traria o Firebase para o pacote inicial.
export {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

/** `hd` só filtra a lista do Google; quem recusa outro domínio são o app e as regras do banco. */
function google(soUnirio: boolean) {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account', ...(soUnirio ? { hd: DOMINIO } : {}) });
  return p;
}

export async function loginWithGoogle(soUnirio = true) {
  return signInWithPopup(auth, google(soUnirio));
}

export async function loginWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(email: string, password: string, displayName: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
  await sendEmailVerification(cred.user);
  return cred;
}

export async function resetUserPassword(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function updateFirebaseDisplayName(displayName: string) {
  if (!auth.currentUser) return;
  const cleaned = displayName.trim().slice(0, 120);
  if (!cleaned) return;
  await updateProfile(auth.currentUser, { displayName: cleaned });
}

export async function logoutUser() {
  return signOut(auth);
}

export async function registerMessagingToken(): Promise<string | null> {
  if (typeof window === 'undefined' || !('Notification' in window)) return null;
  if (Notification.permission !== 'granted') return null;

  try {
    const messagingMod = await import('firebase/messaging');
    const supported = await messagingMod.isSupported();
    if (!supported) return null;

    const messaging = messagingMod.getMessaging(app);
    let serviceWorkerRegistration: ServiceWorkerRegistration | undefined;
    if ('serviceWorker' in navigator) {
      serviceWorkerRegistration = await navigator.serviceWorker.ready;
    }

    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    const token = await messagingMod.getToken(messaging, {
      ...(serviceWorkerRegistration ? { serviceWorkerRegistration } : {}),
      ...(typeof vapidKey === 'string' && vapidKey.trim() ? { vapidKey: vapidKey.trim() } : {}),
    });
    return token || null;
  } catch {
    return null;
  }
}

export async function subscribeForegroundMessages(
  onPayload: (payload: { title?: string; body?: string; data?: Record<string, string> }) => void
): Promise<() => void> {
  if (typeof window === 'undefined') return () => {};
  try {
    const messagingMod = await import('firebase/messaging');
    const supported = await messagingMod.isSupported();
    if (!supported) return () => {};

    const messaging = messagingMod.getMessaging(app);
    const unsub = messagingMod.onMessage(messaging, (payload) => {
      onPayload({
        title: payload.notification?.title,
        body: payload.notification?.body,
        data: payload.data,
      });
    });
    return unsub;
  } catch {
    return () => {};
  }
}


export async function reenviarConfirmacao() {
  if (auth.currentUser) await sendEmailVerification(auth.currentUser);
}

/** Busca de novo a conta: a confirmação do e-mail acontece fora do app. */
export async function recarregarConta() {
  await auth.currentUser?.reload();
  await auth.currentUser?.getIdToken(true);
  return auth.currentUser;
}

export const usaSenha = () => Boolean(auth.currentUser?.providerData.some((p) => p.providerId === 'password'));

/** Apaga tudo o que é da pessoa e, por último, a conta. Pede a identidade antes para não parar no meio. */
export async function apagarConta(senha?: string) {
  const u = auth.currentUser;
  if (!u) return;
  if (senha !== undefined) {
    await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email ?? '', senha));
  } else {
    await reauthenticateWithPopup(u, google(false));
  }
  const refs = [];
  for (const nome of ['faltas', 'eventos', 'materias']) {
    const r = await getDocs(query(collection(db, 'users', u.uid, nome), where('userId', '==', u.uid)));
    refs.push(...r.docs.map((d) => d.ref));
  }
  refs.push(
    doc(db, 'users', u.uid, 'config', 'notificacoes'),
    doc(db, 'users', u.uid, 'config', 'planejamento'),
    doc(db, 'users', u.uid)
  );
  for (let i = 0; i < refs.length; i += 400) {
    const lote = writeBatch(db);
    for (const ref of refs.slice(i, i + 400)) lote.delete(ref);
    await lote.commit();
  }
  await deleteUser(u);
  try {
    await terminate(db);
    await clearIndexedDbPersistence(db);
  } catch {
    // Outra aba aberta segura a cópia; ela some quando o navegador limpar.
  }
}
