/** Sons curtos das cenas, com a mesma água da abertura (public/abertura/som.js). Só tocam se a pessoa ligar. */
let ax: AudioContext | null = null;
const RE = 293.66;
export function tocarSom(tipo: 'critica' | 'limite' | 'grade' | 'novo' | 'fim') {
  try {
    ax ??= new AudioContext();
    if (ax.state === 'suspended') void ax.resume();
    const a = ax;
    const z = a.currentTime + 0.03;
    const tom = (t: number, f0: number, f1: number, sobe: number, v: number, dura: number) => {
      const o = a.createOscillator();
      const g = a.createGain();
      o.frequency.setValueAtTime(f0, z + t);
      o.frequency.exponentialRampToValueAtTime(f1, z + t + sobe);
      g.gain.setValueAtTime(0.0001, z + t);
      g.gain.linearRampToValueAtTime(v, z + t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, z + t + dura);
      o.connect(g).connect(a.destination);
      o.start(z + t);
      o.stop(z + t + dura + 0.05);
    };
    const vidro = (t: number, semi: number, v = 0.16) => {
      const f = RE * 2 ** (semi / 12);
      tom(t, f, f, 0.01, v, 0.9);
      tom(t, f * 2.01, f * 2.01, 0.01, v * 0.28, 0.45);
    };
    const bolha = (t: number, f: number) => tom(t, f, f * 2.2, 0.07, 0.14, 0.12);
    if (tipo === 'critica' || tipo === 'limite') {
      tom(0, 92, 36, 0.3, 0.5, 0.55);
      vidro(0.5, -5, 0.18);
      if (tipo === 'limite') vidro(0.85, -7, 0.18);
    } else if (tipo === 'fim') {
      [0, 4, 7, 12].forEach((s, i) => vidro(0.3 + i * 0.12, s, 0.12));
      tom(3.55, 150, 44, 0.14, 0.4, 0.3);
      for (let i = 0; i < 7; i += 1) bolha(3.65 + i * 0.09, 300 + ((i * 197) % 420));
    } else {
      for (let i = 0; i < 6; i += 1) bolha(0.35 + i * 0.16, 300 + i * 70);
      [0, 4, 7].forEach((s, i) => vidro((tipo === 'grade' ? 1.7 : 1.2) + i * 0.08, s, 0.13));
    }
  } catch {
    // Sem áudio, a cena segue muda.
  }
}
