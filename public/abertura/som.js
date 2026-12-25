// Música e efeitos feitos na hora, sem arquivo. Cada som nasce de um marco da imagem.
import { FALAS, FIM } from './marcos.js';
import { AVISO, CABE, GRADE, NOTIFICA, PONTO, QUEDAS, SALTO } from './cena.js';

const RE = 293.66, PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28];
/** Nota da mesma escala da música: nenhum efeito soa desafinado com ela. */
const grau = (i, oitava = 0) => RE * 2 ** (PENTA[i] / 12 + oitava);
const rnd = (n) => { const x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };

export function trilha(A, saida, z) {
  // ---------- mesa: efeitos, música, eco ----------
  const ganho = (v, para) => { const g = A.createGain(); g.gain.value = v; g.connect(para); return g; };
  const FX = ganho(1, saida), abafa = A.createBiquadFilter(), MUS = ganho(0, abafa), AGUA = ganho(0, saida);
  abafa.type = 'lowpass'; abafa.frequency.value = 9000; abafa.connect(saida);
  const eco = A.createConvolver(), ECO = ganho(0.55, saida); eco.connect(ECO);
  const taxa = A.sampleRate, ruido = A.createBuffer(1, taxa * 2, taxa), rd = ruido.getChannelData(0); for (let i = 0; i < rd.length; i++) rd[i] = Math.random() * 2 - 1;
  const ir = A.createBuffer(2, taxa * 1.5, taxa); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const q = i / d.length; lp += (Math.random() * 2 - 1 - lp) * (0.5 - q * 0.38); d[i] = lp * (1 - q) ** 3 * 0.5; } } eco.buffer = ir;
  const vai = (p, l) => l.forEach(([t, v], i) => (i ? p.linearRampToValueAtTime(v, z + t) : p.setValueAtTime(v, z + t)));

  // ---------- instrumentos ----------
  const liga = (no, p, rev, bus = FX) => { let n = no; if (p && A.createStereoPanner) { const s = A.createStereoPanner(); if (Array.isArray(p)) { s.pan.setValueAtTime(p[0], p[2]); s.pan.linearRampToValueAtTime(p[1], p[3]); } else s.pan.value = p; n.connect(s); n = s; } n.connect(bus); if (rev) { const g = ganho(rev, eco); n.connect(g); } };
  const tom = (t, f0, f1, sobe, v, dura, tipo = 'sine', p = 0, rev = 0.2, at = 0.004, bus) => {
    const o = A.createOscillator(), g = A.createGain(); t += z; o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + sobe); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + dura); o.connect(g); liga(g, p, rev, bus); o.start(t); o.stop(t + at + dura + 0.05);
  };
  const chia = (t, d, f0, f1, v, p0 = 0, p1 = p0, q = 1.1, pico = 0.5, rev = 0.25, tipo = 'bandpass') => {
    const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); t += z; s.buffer = ruido; s.loop = true; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + Math.max(0.002, d * pico)); g.gain.exponentialRampToValueAtTime(0.0002, t + d); s.connect(b).connect(g); liga(g, [p0, p1, t, t + d], rev); s.start(t, rnd(t) * 1.5); s.stop(t + d + 0.02);
  };
  const vidro = (t, f, v, dura = 0.9, p = 0, bus) => { tom(t, f, f, 0.01, v, dura, 'sine', p, 0.5, 0.004, bus); tom(t, f * 2.01, f * 2.01, 0.01, v * 0.28, dura * 0.5, 'sine', p, 0.4, 0.003, bus); tom(t, f * 5.4, f * 5.4, 0.01, v * 0.07, 0.07, 'sine', p, 0.3, 0.001, bus); };
  const bolha = (t, f, v, p = 0) => tom(t, f, f * 2.2, 0.07, v, 0.09, 'sine', p, 0.35);
  const baque = (t, v, p = 0) => { tom(t, 150, 44, 0.14, v, 0.3, 'sine', p, 0.12); chia(t, 0.05, 700, 250, v * 0.35, p, p, 0.7, 0.05, 0.1); };
  /** Toque em botão: desce seco, volta mais agudo. */
  const clique = (t, p = 0, k = 1.35) => { chia(t - 0.03, 0.022, 3200, 2200, 0.5 * k, p, p, 0.9, 0.05, 0.05); tom(t - 0.03, 900, 420, 0.03, 0.34 * k, 0.05, 'triangle', p, 0.05, 0.001); chia(t + 0.055, 0.016, 5200, 4200, 0.26 * k, p, p, 1, 0.05, 0.05); tom(t + 0.055, 1500, 1200, 0.02, 0.12 * k, 0.03, 'triangle', p, 0.05, 0.001); };
  /** Algo aparece na tela: sopro curto e estalo de bolha; `i` sobe na escala. */
  const surge = (t, i = 2, v = 0.22, p = 0) => { v *= 1.35; chia(t, 0.12, 900, 3200, v * 0.42, p, p, 1.2, 0.7, 0.2); tom(t + 0.05, grau(i) * 0.75, grau(i, 1), 0.06, v, 0.13, 'sine', p, 0.4); };
  const some = (t, v = 0.1, p = 0) => { chia(t, 0.24, 2600, 600, v, p, p, 1, 0.25); };
  const tique = (t, i, v = 0.12, p = 0) => { v *= 1.3; tom(t, grau(i, 1), grau(i, 1), 0.01, v, 0.06, 'triangle', p, 0.2, 0.001); chia(t, 0.012, 6000, 5000, v * 0.6, p, p, 1, 0.05, 0.05); };
  const certo = (t, i = 5, v = 0.16, p = 0) => { vidro(t, grau(i), v, 0.3, p); vidro(t + 0.08, grau(i + 2), v, 0.55, p); };
  const roda = (t, v = 0.13, p = 0) => { for (let k = 0; k < 5; k++) tique(t + k * 0.035 + k * k * 0.004, 4 - (k % 2), v * (1 - k * 0.13), p); };
  const splash = (t, v, p = 0, n = 6) => { v *= 0.62; chia(t, 0.5 + v * 0.35, 2600, 380, v * 0.62, p, p, 0.6, 0.04, 0.4); chia(t, 0.16, 900, 260, v * 0.6, p, p, 0.7, 0.05, 0.2); baque(t, v * 0.6, p); for (let k = 0; k < n; k++) bolha(t + 0.1 + k * 0.055 + rnd(t + k) * 0.04, 380 + rnd(t * 3 + k) * 700, v * 0.16, p + (rnd(t + k * 5) - 0.5) * 0.8); };
  /** O saldo é água: um gole para baixo ou para cima. */
  const gole = (t, dir, v = 0.3, p = 0) => { for (let k = 0; k < 4; k++) { const f = dir < 0 ? 520 - k * 95 : 235 + k * 95; tom(t + k * 0.085, f, f * (dir < 0 ? 0.62 : 1.6), 0.08, v * (1 - k * 0.12), 0.11, 'sine', p, 0.3); } chia(t, 0.45, dir < 0 ? 1500 : 350, dir < 0 ? 300 : 1700, v * 0.34, p, p, 1.4, 0.4); };
  const bloco = (t, i, p, v = 0.42) => { baque(t, v, p); tom(t, grau(i), grau(i), 0.01, v * 0.42, 0.2, 'triangle', p, 0.3, 0.002); chia(t, 0.03, 2400, 1200, v * 0.4, p, p, 0.8, 0.05, 0.1); };
  const tranca = (t, p = 0) => { chia(t, 0.018, 4200, 3600, 0.8, p, p, 3, 0.05, 0.15); tom(t, 1250, 1180, 0.02, 0.12, 0.05, 'square', p, 0.15, 0.001); chia(t + 0.075, 0.03, 2300, 1700, 0.5, p, p, 3, 0.05, 0.2); tom(t + 0.075, 420, 260, 0.04, 0.26, 0.08, 'triangle', p, 0.15, 0.001); };
  const cartao = (t, v = 0.2, p = 0) => { chia(t, 0.3, 420, 1900, v * 0.7, p, p, 0.9, 0.6, 0.25); tom(t + 0.16, 230, 180, 0.05, v * 0.7, 0.12, 'sine', p, 0.15); };

  // ---------- partitura: [instante, tocar] ----------
  const E = [], em = (t, f) => E.push([t, () => f(t)]), sobre = (n, t, passo, f) => { for (let i = 0; i < n; i++) em(t + i * passo, (q) => f(q, i)); };
  // 1. mar
  em(0.15, (t) => chia(t, 4.1, 420, 1500, 0.13, 0.95, -0.2, 1.5, 0.75)); sobre(9, 0.7, 0.38, (t, i) => bolha(t + rnd(i) * 0.12, 420 + rnd(i + 4) * 520, 0.075, 0.7 - i * 0.1));
  em(3.75, (t) => chia(t, 0.58, 240, 1500, 0.3, -0.1, -0.1, 0.9, 0.9)); em(SALTO, (t) => { splash(t, 0.85, -0.1, 12); chia(t, 0.6, 500, 3400, 0.2, -0.1, 0, 0.8, 0.35); tom(t, 150, 520, 0.5, 0.12, 0.5, 'triangle'); });
  em(4.86, (t) => chia(t, 0.24, 1100, 3000, 0.17, -0.3, 0.3, 1.6)); sobre(7, 5.02, 0.09, (t, i) => bolha(t, 900 + rnd(i) * 900, 0.055, rnd(i + 2) * 1.6 - 0.8));
  em(6.3, (t) => { chia(t, 1.05, 170, 1500, 0.21, 0, 0, 0.8, 0.85); tom(t, 50, 92, 1, 0.17, 1, 'sine', 0, 0.1, 0.5); });
  // 2. olhos, limite, saldo
  em(7.8, (t) => { bolha(t, 300, 0.3, -0.25); bolha(t + 0.07, 380, 0.3, 0.25); }); em(8.2, (t) => chia(t, 0.13, 1500, 900, 0.1, 0, -0.4, 2)); em(8.45, (t) => chia(t, 0.15, 900, 1700, 0.1, -0.4, 0.4, 2)); em(8.62, (t) => certo(t, 3, 0.15));
  em(10.35, (t) => { chia(t, 0.8, 1900, 260, 0.34, 0, 0, 0.8, 0.25); }); em(11.1, (t) => { surge(t, 1, 0.3); baque(t + 0.06, 0.22); }); em(12.35, (t) => tom(t, 900, 230, 0.58, 0.12, 0.6, 'sine', 0, 0.3, 0.05)); em(12.95, (t) => splash(t, 0.5));
  em(13.35, (t) => { [0, 2, 4, 5].forEach((g, i) => vidro(t + i * 0.07, grau(g), 0.13, 0.8, i * 0.2 - 0.3)); chia(t, 0.4, 500, 2600, 0.12); });
  // 3. a conta
  em(14.8, (t) => surge(t, 2)); sobre(4, 16.1, 0.09, (t, i) => { surge(t, i + 1, 0.2, i * 0.3 - 0.45); chia(t, 0.03, 3600, 2500, 0.16, i * 0.3 - 0.45); }); em(17.2, (t) => { tique(t, 6, 0.2, 0.4); bolha(t, 520, 0.16, 0.4); });
  em(17.65, (t) => tom(t, 980, 260, 0.45, 0.13, 0.47, 'sine', 0.4, 0.25, 0.04)); em(18.12, (t) => splash(t, 0.7, 0.35, 9)); sobre(8, 18.15, 0.09, (t, i) => tique(t, i, 0.17, i * 0.08 - 0.3)); em(18.86, (t) => { [0, 2, 3, 5].forEach((g) => vidro(t, grau(g), 0.12, 1.3)); });
  sobre(3, 19.6, 0.13, (t, i) => surge(t, i + 3, 0.18, i * 0.35 - 0.35)); sobre(3, 20.05, 0.13, (t, i) => tique(t, i + 5, 0.13, i * 0.35 - 0.35)); em(22.25, (t) => some(t));
  // 4. faltou, errou, semana passada
  em(22.5, (t) => cartao(t)); em(24.3, (t) => clique(t)); em(24.35, (t) => { gole(t + 0.03, -1); roda(t + 0.04); }); em(24.55, (t) => tique(t, 3, 0.1, -0.3)); em(28, (t) => clique(t, 0.3)); em(28.05, (t) => { gole(t + 0.03, 1); roda(t + 0.04); certo(t + 0.36, 4, 0.12); });
  em(29.6, (t) => some(t)); em(30, (t) => cartao(t)); em(30.7, (t) => chia(t, 0.8, 700, 1700, 0.17, 0.6, -0.6, 1.3)); sobre(6, 30.78, 0.1, (t, i) => tique(t, 1, 0.09, 0.5 - i * 0.2)); em(32.45, (t) => clique(t)); em(32.5, (t) => { gole(t + 0.03, -1); roda(t + 0.04); bolha(t + 0.3, 420, 0.12); });
  // 5. aperta, para, avisa
  QUEDAS.forEach((q, i) => { const p = i % 2 ? 0.5 : -0.5; em(q - 0.4, (t) => chia(t, 0.4, 1800, 500, 0.14, p, p, 1.8, 0.85)); em(q, (t) => { splash(t, 0.34 + i * 0.035, p, 3); tom(t, 128 - i * 9, 56, 0.13, 0.15 + i * 0.025, 0.24, 'sine', p, 0.1); tique(t + 0.02, 6 - i, 0.13, p); }); });
  em(AVISO, (t) => { tom(t, 92, 36, 0.3, 0.3, 0.55, 'sine', 0, 0.35); chia(t, 0.12, 500, 120, 0.5, 0, 0, 0.7, 0.05, 0.4); }); em(AVISO + 0.45, (t) => { vidro(t, 220, 0.2, 1.1); vidro(t, 233.08, 0.055, 0.8); }); em(37.35, (t) => { [220, 196, 174.61].forEach((f, i) => tom(t + i * 0.13, f, f, 0.01, 0.13, 0.35, 'triangle', 0, 0.4, 0.01)); });
  em(40.35, (t) => chia(t, 0.75, 300, 2100, 0.2, -0.5, 0.4, 0.8, 0.7));
  // 6. emendar
  sobre(4, 41.1, 0.09, (t, i) => surge(t, i + 2, 0.22, i * 0.3 - 0.45)); em(44, (t) => clique(t, -0.15)); em(44.08, (t) => { gole(t + 0.02, -1, 0.18); roda(t + 0.12, 0.11, 0.3); }); em(44.75, (t) => { surge(t, 5, 0.28); baque(t + 0.06, 0.3); }); em(44.98, (t) => { [3, 5, 7].forEach((g, i) => vidro(t + i * 0.06, grau(g), 0.16, 1)); });
  em(45.15, (t) => { splash(t, 0.45, -0.7, 5); chia(t, 0.8, 500, 2300, 0.13, -0.8, 0.8, 1, 0.45); }); sobre(4, 45.2, 0.15, (t, i) => bloco(t, i + 3, i * 0.4 - 0.6, 0.22)); em(45.95, (t) => splash(t, 0.65, 0.75, 9)); em(46.45, (t) => chia(t, 0.95, 260, 620, 0.2, 0.7, 0, 1.4)); sobre(5, 46.55, 0.15, (t, i) => bolha(t, 320 + rnd(i) * 260, 0.08, 0.6 - i * 0.14)); em(46.9, (t) => some(t));
  // 7. regra do professor
  em(47.5, (t) => surge(t, 2)); em(47.7, (t) => cartao(t, 0.17)); em(50.5, (t) => clique(t, 0.2)); em(51, (t) => { chia(t, 0.45, 800, 2200, 0.17, 0.1, 0.3, 1.5); sobre5(t); }); em(51.5, (t) => { tranca(t, 0.2); }); em(51.9, (t) => { roda(t, 0.17); gole(t, 1, 0.2); [2, 3, 5].forEach((g) => vidro(t + 0.2, grau(g), 0.11, 1)); });
  function sobre5(t) { for (let i = 0; i < 5; i++) tique(t + i * 0.08, i, 0.1, 0.2); }
  em(53.75, (t) => some(t));
  // 8. provas na agenda
  em(54, (t) => { chia(t, 0.5, 260, 1500, 0.26, 0, 0, 0.9, 0.7); baque(t + 0.4, 0.26); }); NOTIFICA.forEach((n, i) => { em(n - 0.75, (t) => { tom(t, 210 + i * 30, 640 + i * 90, 0.62, 0.13, 0.66, 'sine', i % 2 ? 0.3 : -0.3, 0.3, 0.05); for (let k = 0; k < 4; k++) bolha(t + 0.1 + k * 0.13, 420 + k * 110, 0.07, i % 2 ? 0.3 : -0.3); }); em(n, (t) => { chia(t, 0.03, 3000, 1500, 0.24, 0, 0, 0.8, 0.05); baque(t, 0.2); vidro(t + 0.02, grau(5 + i), 0.16, 0.5); vidro(t + 0.13, grau(7 + i), 0.16, 0.8); }); }); em(59.75, (t) => some(t, 0.14));
  // 9. grade: cada matéria tem peso, lugar e nota
  em(60.3, (t) => { cartao(t, 0.26); }); sobre(5, 60.45, 0.07, (t, i) => tique(t, i, 0.09, i * 0.25 - 0.5));
  GRADE.forEach(([, , , , l, t0], i) => { const p = (l[0] - 2) * 0.28; em(t0 - 0.38, (t) => chia(t, 0.38, 2200, 480, 0.15, p, p, 1.6, 0.85)); em(t0, (t) => bloco(t, [0, 2, 3, 4, 5, 1, 7][i], p)); });
  em(65.55, (t) => { for (let k = 0; k < 2; k++) { tom(t + k * 0.13, 185, 178, 0.1, 0.17, 0.11, 'sawtooth', -0.2, 0.1); tom(t + k * 0.13, 196, 190, 0.1, 0.17, 0.11, 'sawtooth', 0.2, 0.1); } for (let k = 0; k < 7; k++) chia(t + k * 0.065, 0.02, 1700, 1100, 0.2 * (1 - k * 0.12), k % 2 ? 0.2 : -0.2); });
  em(65.65, (t) => surge(t, 1, 0.2, -0.2)); em(66.5, (t) => { tranca(t, 0.1); }); em(66.62, (t) => surge(t, 0, 0.17, 0.1)); em(67.75, (t) => { chia(t, 0.45, 600, 2300, 0.21, -0.2, 0.5, 1.2, 0.5); bolha(t, 380, 0.15); }); em(68.25, (t) => bloco(t, 6, 0.55, 0.36)); em(68, (t) => some(t, 0.13));
  em(CABE, (t) => { [0, 3, 4, 5, 7].forEach((g, i) => vidro(t + i * 0.05, grau(g), 0.14, 1.5, i * 0.25 - 0.5)); surge(t, 5, 0.2); }); em(CABE + 0.2, (t) => tique(t, 8, 0.14));
  // 10. debaixo d'água
  em(70.55, (t) => { chia(t, 1.3, 1900, 190, 0.17, 0, 0, 0.7, 0.3); tom(t, 120, 48, 1, 0.15, 1.1, 'sine', 0, 0.2, 0.2); for (let i = 0; i < 12; i++) bolha(t + 0.3 + i * 0.1, 260 + rnd(i) * 460, 0.09, rnd(i + 3) * 1.6 - 0.8); });
  em(71.25, (t) => cartao(t, 0.17)); em(71.9, (t) => { chia(t, 0.13, 3600, 1300, 0.34, -0.3, 0.3, 1.4, 0.3); tom(t + 0.1, 620, 150, 0.32, 0.17, 0.34, 'triangle', 0, 0.3); }); em(72.4, (t) => surge(t, 4, 0.2, 0.3)); em(72.62, (t) => certo(t, 4, 0.13, 0.3));
  em(74, (t) => { tom(t, 180, 470, 0.7, 0.17, 0.9, 'sine', 0, 0.5, 0.2); [2, 5].forEach((g) => vidro(t + 0.55, grau(g), 0.12, 1.4)); }); em(74.3, (t) => { surge(t, 0, 0.13, -0.6); surge(t + 0.08, 1, 0.13, 0.6); }); em(74.5, (t) => tranca(t, 0.3)); em(76.75, (t) => { bolha(t, 520, 0.26); chia(t, 0.05, 2600, 1500, 0.2, 0, 0, 1, 0.05); });
  // 11. volta à superfície, marca, períodos
  em(77.2, (t) => chia(t, 0.95, 280, 2600, 0.19, 0, 0, 0.8, 0.85)); em(78.15, (t) => splash(t, 0.6, 0, 9)); sobre(6, 78.52, 0.07, (t, i) => { vidro(t, grau(i), 0.14, 0.6, i * 0.2 - 0.5); bolha(t, 300 + i * 60, 0.1, i * 0.2 - 0.5); });
  em(PONTO - 0.4, (t) => tom(t, 1200, 420, 0.38, 0.1, 0.4, 'sine', 0.4, 0.3, 0.05)); [0, 0.286, 0.571, 0.857].forEach((d, i) => em(PONTO + d, (t) => { baque(t, 0.42 * 0.55 ** i, 0.35); vidro(t, grau(5), 0.2 * 0.6 ** i, 0.5, 0.35); }));
  em(80.4, (t) => chia(t, 0.4, 700, 2600, 0.1)); sobre(8, 81.4, 0.09, (t, i) => { chia(t, 0.4, 500, 1500, 0.06, i * 0.22 - 0.8); surge(t + 0.42, i + 1, 0.16, i * 0.22 - 0.8); });
  em(83.95, (t) => { vidro(t, grau(3), 0.11, 1.2); vidro(t + 0.24, grau(5), 0.12, 1.7); vidro(t + 0.24, grau(0), 0.06, 1.7); });

  // ---------- música: 90 por minuto, submarina ----------
  const TEMPO = 60 / 90, ACORDES = [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 7]];
  const parte = (ini, fim) => { for (let k = 0; ini + k * TEMPO < fim - 0.05; k++) em(ini + k * TEMPO, (t) => {
    const ac = ACORDES[Math.floor(k / 4) % 4], b = k % 4, m = (s, o = 0) => (RE / 2) * 2 ** (s / 12 + o);
    if (!b) { const d = Math.min(TEMPO * 4, fim - t); ac.forEach((s, i) => { tom(t, m(s), m(s) * 1.002, d, 0.05, d * 1.15, 'triangle', i * 0.4 - 0.6, 0.5, Math.min(0.5, d * 0.3), MUS); }); }
    if (b === 0 || b === 2) { tom(t, 105, 46, 0.1, 0.34, 0.2, 'sine', 0, 0, 0.003, MUS); tom(t, m(ac[0], -1), m(ac[0], -1), 0.01, 0.15, 0.42, 'sine', 0, 0, 0.01, MUS); }
    for (let j = 0; j < 2; j++) { const s = ac[(b * 2 + j * 3) % 4], q = t + (j * TEMPO) / 2; if (q < fim) vidro(q, m(s, 1 + ((b + j) % 3 === 2 ? 1 : 0)), j ? 0.05 : 0.075, 0.4, j ? 0.45 : -0.45, MUS); }
  }); };
  parte(10.4, 34.4); parte(41, 84.2);
  // A música abre espaço para a voz e volta nas pausas.
  const mus = [[0, 0], [10.3, 0], [11, 1.2]]; for (const [ini, de, ate] of FALAS) { const fim = ini + ate - de; if (ini < 11 || (ini > 34 && ini < 40)) continue; mus.push([Math.max(mus.at(-1)[0] + 0.01, ini - 0.18), mus.at(-1)[1]], [Math.max(mus.at(-1)[0] + 0.02, ini), 0.95], [fim, 0.95], [fim + 0.3, 1.9]); }
  const m2 = mus.filter(([t]) => t < 33.9 || t > 41.05); const corte = m2.findIndex(([t]) => t > 41); m2.splice(corte, 0, [34, m2[corte - 1][1]], [36.2, 0], [40.9, 0], [41.05, 1.2]); vai(MUS.gain, [...m2.filter(([t]) => t < 83.5), [83.6, 1.7], [FIM - 0.1, 0]]);
  vai(abafa.frequency, [[0, 9000], [70.6, 9000], [71.4, 520], [76.9, 520], [78.1, 9000]]);
  const F1 = 2, F2 = 1.75, fx = [[0, F1]]; for (const [ini, de, ate] of FALAS) { const fim = ini + ate - de; fx.push([Math.max(fx.at(-1)[0] + 0.01, ini - 0.05), fx.at(-1)[1]], [ini + 0.03, F2], [fim, F2], [fim + 0.12, F1]); } vai(FX.gain, fx.map((x, i) => [i ? Math.max(x[0], fx[i - 1][0]) : 0, x[1]]));
  // água ao fundo; some antes dos dois silêncios
  { const s = A.createBufferSource(), b = A.createBiquadFilter(), l = A.createOscillator(), lg = A.createGain(); s.buffer = ruido; s.loop = true; b.type = 'lowpass'; b.frequency.value = 520; l.frequency.value = 0.21; lg.gain.value = 240; l.connect(lg).connect(b.frequency); s.connect(b).connect(AGUA); s.start(z); l.start(z); s.stop(z + FIM); l.stop(z + FIM); }
  vai(AGUA.gain, [[0, 0], [0.4, 0.17], [7.2, 0.17], [7.42, 0], [7.8, 0], [10.4, 0.03], [36.2, 0.03], [36.36, 0], [40.9, 0], [41.3, 0.03], [70.5, 0.03], [71.3, 0.13], [77, 0.13], [78.3, 0.08], [FIM - 1, 0.06], [FIM, 0]]);

  E.sort((a, b) => a[0] - b[0]); let n = 0;
  /** Cria só os sons dos próximos instantes: leve para o celular. */
  return { ate(t) { while (n < E.length && E[n][0] <= t) { E[n][1](); n++; } }, total: E.length, marcos: E.map((e) => e[0]) };
}
/** Volume final: aperta o que passa e arredonda o pico, para nunca estourar. */
export function mesa(A) {
  const k = A.createDynamicsCompressor(), g = A.createGain(), w = A.createWaveShaper(), n = 1025, c = new Float32Array(n); k.threshold.value = -9; k.ratio.value = 8; k.attack.value = 0.003; k.release.value = 0.16; g.gain.value = 0.8;
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); c[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
  w.curve = c; k.connect(g).connect(w).connect(A.destination); return k;
}
