/**
 * Impede que a mesma ação rode duas vezes ao mesmo tempo (toque duplo).
 * Uma chamada repetida com a mesma chave recebe a promessa da primeira.
 *
 * A chave é liberada quando a ação termina ou após `maxHoldMs`: sem internet o
 * Firestore só confirma a gravação ao reconectar, e a trava não pode durar até lá.
 */
export function createSingleFlight(maxHoldMs = 2000) {
  const inFlight = new Map<string, Promise<unknown>>();

  return function run<T>(key: string, action: () => Promise<T>): Promise<T> {
    const current = inFlight.get(key);
    if (current) return current as Promise<T>;

    const promise = action();
    inFlight.set(key, promise);

    const release = () => {
      clearTimeout(timer);
      if (inFlight.get(key) === promise) inFlight.delete(key);
    };
    const timer = setTimeout(release, maxHoldMs);
    promise.then(release, release);
    return promise;
  };
}
