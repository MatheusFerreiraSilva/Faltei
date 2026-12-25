import React, { useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { NotificationPreferences } from '../../types/domain';

interface BannerNotificacoesProps {
  notificationPrefs?: NotificationPreferences;
  onActivateNotifications?: () => Promise<{ permission: NotificationPermission | 'unsupported' }>;
}

/** Convite para ativar o resumo noturno, enquanto a permissão não foi decidida. */
export const BannerNotificacoes: React.FC<BannerNotificacoesProps> = ({
  notificationPrefs,
  onActivateNotifications,
}) => {
  const [notifBannerDismissed, setNotifBannerDismissed] = useState(false);
  const [activatingNotif, setActivatingNotif] = useState(false);

  const visible =
    'Notification' in window &&
    Notification.permission === 'default' &&
    !notificationPrefs?.ativo &&
    !notifBannerDismissed;
  if (!visible || !onActivateNotifications) return null;

  return (
    <section
      data-testid="hoje-notif-banner"
      className="bento-card p-3.5 sm:px-5 bg-white dark:bg-[#0D1644] border-[#0E1A59]/25 dark:border-[#3B52B8] flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-[#FCE7F3] dark:bg-[#EC1580]/20 text-[#EC1580] dark:text-[#FF70B8] flex items-center justify-center shrink-0">
          <BellRing className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
            Plantão Noturno do Cúmplice
          </p>
          <p className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] truncate">
            Receba um briefing às 20:30 com aulas em risco, provas e cancelamentos de amanhã.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          disabled={activatingNotif}
          onClick={async () => {
            setActivatingNotif(true);
            try {
              await onActivateNotifications();
            } finally {
              setActivatingNotif(false);
            }
          }}
          className="min-h-[34px] px-3 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-[11px] font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6] transition-colors whitespace-nowrap"
        >
          {activatingNotif ? 'Ativando...' : 'Ativar lembrete'}
        </button>
        <button
          type="button"
          aria-label="Dispensar banner de notificações"
          onClick={() => setNotifBannerDismissed(true)}
          className="min-h-[34px] min-w-[34px] rounded-xl border border-[#CBD5E1] dark:border-[#24368A] text-[#475569] dark:text-[#A5B4FC] hover:text-[#0E1A59] dark:hover:text-[#F8FAFC] flex items-center justify-center"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
