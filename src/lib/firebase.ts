import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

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
export const googleProvider = new GoogleAuthProvider();

export const ADMIN_EMAIL = 'mat.ben.henrique@gmail.com';
export const ADMIN_BOOTSTRAP_EMAIL = ADMIN_EMAIL;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    // Sem o identificador do aluno: o console pode aparecer em prints e relatos de erro.
    path: path?.replace(/^users\/[^/]+/, 'users/{uid}') ?? null,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error('Não deu para salvar ou carregar seus dados. Verifique a internet e tente de novo.', {
    cause: error,
  });
}

export async function loginWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function loginWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(email: string, password: string, displayName: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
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

