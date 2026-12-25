import React, { useSyncExternalStore } from 'react';
import { AlertTriangle, CloudUpload, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { assinarGravacao, lerGravacao, limparErroGravacao } from '../lib/gravacao';

const PILULA =
  'fixed top-3 left-1/2 -translate-x-1/2 z-[60] w-max max-w-[calc(100vw-24px)] flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white shadow-lg';

/** Aviso discreto de internet, envio pendente ou gravação recusada. */
export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { pendentes, erro } = useSyncExternalStore(assinarGravacao, lerGravacao);

  if (erro) {
    return (
      <div role="alert" className={`${PILULA} bg-[#C70F69] pr-1`}>
        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{erro}</span>
        <button
          type="button"
          onClick={limparErroGravacao}
          aria-label="Fechar aviso"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (!isOnline) {
    return (
      <div role="status" className={`${PILULA} bg-[#0E1A59] dark:bg-[#142263]`}>
        <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#FF8FC4]" aria-hidden="true" />
        <span>Sem internet. Pode usar: enviamos quando voltar.</span>
      </div>
    );
  }

  if (pendentes > 0) {
    return (
      <div role="status" className={`${PILULA} bg-[#0E1A59] dark:bg-[#142263] pointer-events-none`}>
        <CloudUpload className="w-3.5 h-3.5 shrink-0 text-[#B9C4FF]" aria-hidden="true" />
        <span>Enviando…</span>
      </div>
    );
  }

  return null;
};
