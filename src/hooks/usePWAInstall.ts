import { useSyncExternalStore } from 'react';

interface PedidoDeInstalacao extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
// O iPad se apresenta como Mac; o toque entrega.
const isIOS = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
/** Navegador de dentro do Instagram, WhatsApp e afins, de onde não dá para instalar. */
const dentroDeApp = /instagram|fban|fbav|whatsapp|line\//i.test(ua);

let pedido: PedidoDeInstalacao | null = null;
let instalado =
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true);
let retrato = { isInstallable: false, isInstalled: instalado };
const ouvintes = new Set<() => void>();
const avisarTodos = () => {
  retrato = { isInstallable: !!pedido, isInstalled: instalado };
  ouvintes.forEach((f) => f());
};

// O navegador avisa uma vez só, às vezes antes de a tela montar; por isso a escuta começa aqui.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pedido = e as PedidoDeInstalacao;
    avisarTodos();
  });
  window.addEventListener('appinstalled', () => {
    pedido = null;
    instalado = true;
    avisarTodos();
  });
}

async function install(): Promise<boolean> {
  if (!pedido) return false;
  const p = pedido;
  await p.prompt();
  const { outcome } = await p.userChoice;
  // O navegador só aceita usar cada pedido uma vez.
  pedido = null;
  instalado ||= outcome === 'accepted';
  avisarTodos();
  return outcome === 'accepted';
}

export function usePWAInstall() {
  const estado = useSyncExternalStore(
    (f) => {
      ouvintes.add(f);
      return () => ouvintes.delete(f);
    },
    () => retrato
  );
  return { ...estado, isIOS, dentroDeApp, install };
}
