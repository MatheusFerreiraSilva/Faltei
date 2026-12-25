import { useCallback, useEffect, useState } from 'react';
import { handleFirestoreError, OperationType } from '../lib/erros';
import {
  db,
  doc,
  onSnapshot,
  registerMessagingToken,
  serverTimestamp,
  setDoc,
  subscribeForegroundMessages,
} from '../lib/nuvem';
import {
  AvisoColetivo,
  NotificationDigestPayload,
  NotificationPreferences,
  SemAulaConsenso,
  SemestreConfig,
  UserEvento,
  UserFalta,
  UserMateria,
} from '../types/domain';
import { LEMBRETE_NOTURNO_ATIVO } from '../config';
import { calculateMateriaStats } from '../utils/attendance';
import {
  buildTomorrowDigestNotification,
  DEFAULT_NOTIFICATION_PREFS,
  shouldTriggerNightlyDigest,
} from '../utils/notifications';
import { patchLocalState } from './localState';
import { normalizeTime24h } from './materiaFactory';
import { SessionStore } from './useSessionStore';

interface NotificationContext {
  todayStr: string;
  semestreConfig: SemestreConfig;
  materias: UserMateria[];
  faltas: UserFalta[];
  eventos: UserEvento[];
  avisosColetivos: AvisoColetivo[];
  semAulaConsensoMap: Record<string, SemAulaConsenso>;
}

/** Preferências e disparo do resumo noturno ("Plantão Noturno do Cúmplice"). */
export function useNotificationStore(
  { authReady, firebaseUser }: SessionStore,
  {
    todayStr,
    semestreConfig,
    materias,
    faltas,
    eventos,
    avisosColetivos,
    semAulaConsensoMap,
  }: NotificationContext
) {
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFS
  );

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const notifRef = doc(db, 'users', firebaseUser.uid, 'config', 'notificacoes');
    return onSnapshot(
      notifRef,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as Partial<NotificationPreferences>;
          setNotificationPrefs({
            ativo: Boolean(d.ativo),
            horarioNoturno: normalizeTime24h(d.horarioNoturno, '20:30'),
            alertasRisco: d.alertasRisco !== false,
            alertasAvaliacao: d.alertasAvaliacao !== false,
            alertasTurma: d.alertasTurma !== false,
            ...(typeof d.fcmToken === 'string' ? { fcmToken: d.fcmToken } : {}),
            ...(typeof d.ultimoDisparoData === 'string'
              ? { ultimoDisparoData: d.ultimoDisparoData }
              : {}),
          });
        } else {
          setNotificationPrefs(DEFAULT_NOTIFICATION_PREFS);
        }
      },
      (error) => {
        console.warn('Notification config listener warning:', error.message);
      }
    );
  }, [authReady, firebaseUser]);

  const updateNotificationPrefs = useCallback(
    async (patch: Partial<NotificationPreferences>): Promise<{ permission: NotificationPermission | 'unsupported' }> => {
      let permission: NotificationPermission | 'unsupported' =
        typeof window !== 'undefined' && 'Notification' in window
          ? Notification.permission
          : 'unsupported';

      let nextAtivo = patch.ativo !== undefined ? patch.ativo : notificationPrefs.ativo;
      let nextFcmToken = patch.fcmToken ?? notificationPrefs.fcmToken;

      if (patch.ativo === true && permission === 'default' && 'Notification' in window) {
        try {
          permission = await Notification.requestPermission();
        } catch {
          permission = Notification.permission;
        }
      }

      if (patch.ativo === true && permission === 'denied') {
        nextAtivo = false;
      }

      if (nextAtivo && permission === 'granted') {
        const token = await registerMessagingToken();
        if (token) nextFcmToken = token;
      }

      const nextPrefs: NotificationPreferences = {
        ativo: nextAtivo,
        horarioNoturno: normalizeTime24h(
          patch.horarioNoturno,
          normalizeTime24h(notificationPrefs.horarioNoturno, '20:30')
        ),
        alertasRisco:
          patch.alertasRisco !== undefined ? patch.alertasRisco : notificationPrefs.alertasRisco,
        alertasAvaliacao:
          patch.alertasAvaliacao !== undefined
            ? patch.alertasAvaliacao
            : notificationPrefs.alertasAvaliacao,
        alertasTurma:
          patch.alertasTurma !== undefined ? patch.alertasTurma : notificationPrefs.alertasTurma,
        ...(nextFcmToken ? { fcmToken: nextFcmToken.slice(0, 512) } : {}),
        ...(patch.ultimoDisparoData || notificationPrefs.ultimoDisparoData
          ? { ultimoDisparoData: patch.ultimoDisparoData || notificationPrefs.ultimoDisparoData }
          : {}),
      };

      setNotificationPrefs(nextPrefs);

      if (!firebaseUser) {
        patchLocalState({ notificationPrefs: nextPrefs });
        return { permission };
      }

      const path = `users/${firebaseUser.uid}/config/notificacoes`;
      try {
        await setDoc(doc(db, 'users', firebaseUser.uid, 'config', 'notificacoes'), {
          ...nextPrefs,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }

      return { permission };
    },
    [firebaseUser, notificationPrefs]
  );

  const showSystemNotification = useCallback(async (payload: NotificationDigestPayload) => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return { shown: false, reason: 'Navegador sem suporte a notificações.' };
    }
    let perm = Notification.permission;
    if (perm === 'default') {
      try {
        perm = await Notification.requestPermission();
      } catch {
        perm = Notification.permission;
      }
    }
    if (perm !== 'granted') {
      return {
        shown: false,
        reason: 'Permissão de notificações não concedida neste navegador.',
      };
    }

    const notifOptions: NotificationOptions & { vibrate?: number[] } = {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/badge-96x96.png',
      vibrate: [120, 60, 120],
      tag: 'faltei-cumplice-digest',
      data: {
        url: `/?tab=${payload.targetTab}${
          payload.materiaId ? `&materiaId=${encodeURIComponent(payload.materiaId)}` : ''
        }`,
        tab: payload.targetTab,
        ...(payload.materiaId ? { materiaId: payload.materiaId } : {}),
      },
    };

    try {
      if ('serviceWorker' in navigator) {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
        ]);
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(payload.title, notifOptions);
          return { shown: true };
        }
      }
      new Notification(payload.title, {
        body: payload.body,
        icon: '/pwa-192x192.png',
      });
      return { shown: true };
    } catch {
      return {
        shown: false,
        reason: 'Não foi possível exibir a notificação do sistema neste dispositivo.',
      };
    }
  }, []);

  const testCumpliceNotification = useCallback(async () => {
    const statsList = materias.map((m) =>
      calculateMateriaStats(m, faltas, semestreConfig, todayStr)
    );
    const payload = buildTomorrowDigestNotification({
      todayStr,
      semestreConfig,
      materias,
      statsList,
      faltas,
      eventos,
      avisosColetivos,
      semAulaConsensoMap,
      currentUserUid: firebaseUser?.uid || 'local_preview',
      prefs: notificationPrefs,
    });

    const result = await showSystemNotification(payload);
    return { ...result, payload };
  }, [
    avisosColetivos,
    eventos,
    faltas,
    firebaseUser?.uid,
    materias,
    notificationPrefs,
    semAulaConsensoMap,
    semestreConfig,
    showSystemNotification,
    todayStr,
  ]);

  // Foreground FCM messages & background nightly briefing scheduler ("Plantão Noturno do Cúmplice")
  useEffect(() => {
    let unsubFcm: (() => void) | null = null;
    if (LEMBRETE_NOTURNO_ATIVO && firebaseUser) {
      void subscribeForegroundMessages((incomingMsg) => {
        if (!incomingMsg.title) return;
        void showSystemNotification({
          scenario: 'maratona',
          title: incomingMsg.title,
          body: incomingMsg.body || '',
          targetDate: todayStr,
          targetTab: 'hoje',
        });
      }).then((fn) => {
        unsubFcm = fn;
      });
    }
    return () => {
      if (unsubFcm) unsubFcm();
    };
  }, [firebaseUser, showSystemNotification, todayStr]);

  useEffect(() => {
    if (!notificationPrefs.ativo) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    const checkAndFireNightly = async () => {
      if (Notification.permission !== 'granted') return;
      if (
        !shouldTriggerNightlyDigest({
          prefs: notificationPrefs,
          now: new Date(),
          todayStr,
        })
      ) {
        return;
      }

      const statsList = materias.map((m) =>
        calculateMateriaStats(m, faltas, semestreConfig, todayStr)
      );
      const payload = buildTomorrowDigestNotification({
        todayStr,
        semestreConfig,
        materias,
        statsList,
        faltas,
        eventos,
        avisosColetivos,
        semAulaConsensoMap,
        currentUserUid: firebaseUser?.uid || 'local_preview',
        prefs: notificationPrefs,
      });

      const res = await showSystemNotification(payload);
      if (res.shown) {
        await updateNotificationPrefs({ ultimoDisparoData: todayStr });
      }
    };

    void checkAndFireNightly();
    const timer = window.setInterval(() => {
      void checkAndFireNightly();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [
    avisosColetivos,
    eventos,
    faltas,
    firebaseUser,
    materias,
    notificationPrefs,
    semAulaConsensoMap,
    semestreConfig,
    showSystemNotification,
    todayStr,
    updateNotificationPrefs,
  ]);

  return { notificationPrefs, setNotificationPrefs, updateNotificationPrefs, testCumpliceNotification };
}
