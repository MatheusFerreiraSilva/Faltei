import { useEffect, useRef, useState } from 'react';
import { toIsoDateLocal } from '../utils/attendance';

export function msUntilNextLocalDay(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return next.getTime() - now.getTime();
}

/** Data local de hoje, atualizada à meia-noite e quando o app volta ao primeiro plano. */
export function useTodayStr(): string {
  const [today, setToday] = useState(() => toIsoDateLocal(new Date()));

  useEffect(() => {
    let timer: number;
    const refresh = () => {
      setToday(toIsoDateLocal(new Date()));
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, msUntilNextLocalDay(new Date()) + 500);
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  return today;
}

/** Quando o dia vira, leva junto a data selecionada, se ela ainda era a de "hoje". */
export function useFollowToday(
  todayStr: string,
  setDate: (update: (current: string) => string) => void
): void {
  const previous = useRef(todayStr);
  useEffect(() => {
    const old = previous.current;
    if (old === todayStr) return;
    previous.current = todayStr;
    setDate((current) => (current === old ? todayStr : current));
  }, [setDate, todayStr]);
}
