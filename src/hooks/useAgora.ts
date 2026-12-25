import { useEffect, useState } from 'react';

const ler = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Hora local "HH:MM", atualizada enquanto a tela está aberta. */
export function useAgora(): string {
  const [agora, setAgora] = useState(ler);
  useEffect(() => {
    const t = setInterval(() => setAgora(ler()), 20_000);
    const volta = () => setAgora(ler());
    document.addEventListener('visibilitychange', volta);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', volta);
    };
  }, []);
  return agora;
}

export function useTela(consulta: string): boolean {
  const [vale, setVale] = useState(() => window.matchMedia(consulta).matches);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const muda = () => setVale(m.matches);
    muda();
    m.addEventListener('change', muda);
    return () => m.removeEventListener('change', muda);
  }, [consulta]);
  return vale;
}
