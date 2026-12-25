// A cena é uma função do tempo e do formato: o mesmo instante dá sempre o mesmo quadro.
import { CENAS } from './marcos.js';

const AZ = '#0E1A59', MG = '#EC1580', AGUA = '#3448B5', PV = '#B9C4FF', FOLGA = '#BFE3D0', OURO = '#FFD27A', ROSA = '#FF8FC4', NEVE = '#E6E9F0', CINZA = '#475569';
let c, W, H, T, F, K, IX, IY, LARG; // contexto, tela, instante, formato, escala, âncora da interface
const imagem = (s) => Object.assign(new Image(), { src: new URL(s, import.meta.url).href });
const FR = imagem('mascote.webp'), LA = imagem('mascote-lado.webp');
export const pronto = () => Promise.all([FR.decode(), LA.decode(), document.fonts.load('900 20px Nunito')]);

// ---------- tempo e curvas ----------
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (a, b, t = T) => cl((t - a) / (b - a)), mix = (a, b, p) => a + (b - a) * p;
const oe = (p) => (p >= 1 ? 1 : 1 - 2 ** (-10 * p)), ie = (p) => (p <= 0 ? 0 : 2 ** (10 * p - 10)), io = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2), q2 = (p) => p * p;
const bk = (p, s = 1.7) => 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
/** Valor que muda em marcos: [[instante, valor, duração]]. */
const faixa = (l, curva = io, t = T) => {
  let v = l[0][1];
  for (let i = 1; i < l.length && t >= l[i][0]; i++) v = mix(v, l[i][1], curva(seg(l[i][0], l[i][0] + (l[i][2] ?? 0.6), t)));
  return v;
};
const entre = (a, b, e = 0.35, s = 0.25) => oe(seg(a, a + e)) * (1 - seg(b - s, b));
const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const cor = (l) => {
  let v = hx(l[0][1]);
  for (const [t, h, d = 0.6] of l.slice(1)) { const p = io(seg(t, t + d)); if (p) v = hx(h).map((x, i) => mix(v[i], x, p)); }
  return `rgb(${v.map(Math.round)})`;
};
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- marcos da imagem ----------
export const SALDO = [[17.2, '0h'], ...[2, 4, 6, 8, 10, 12, 14, 16].map((n, i) => [18.15 + i * 0.09, n + 'h']), [24.35, '14h'], [28.05, '16h'], [32.5, '14h'],
  [34.6, '12h'], [35.0, '10h'], [35.35, '8h'], [35.65, '6h'], [35.95, '4h'], [36.25, '2h'], [44.1, '14h'], [47.6, '16h'], [51.9, '3 aulas']];
export const QUEDAS = [34.6, 35.0, 35.35, 35.65, 35.95, 36.25];
export const TOQUES = [24.3, 28, 32.45, 44];
export const AVISO = 36.35, PONTO = 80.15, SALTO = 4.35;
export const NOTIFICA = [56, 56.7, 57.4];
export const GRADE = [
  // nome, cor, horas, [coluna, linha] no celular, [coluna, linha] nas telas largas, chega em
  ['Farmaco', 0, 2, [0, 0], [0, 0], 62.4], ['Imuno', 1, 2, [1, 0], [1, 1], 62.75], ['Psico', 2, 1, [2, 0], [2, 0], 63.1], ['Saúde', 1, 2, [0, 2.1], [3, 0], 63.45],
  ['Semio', 0, 2, [1, 0], [1, 1], 65.55, [2, 1.1], [4, 0], 67.75], ['Clínica', 3, 1.9, [1, 2.1], [2, 1.1], 66.35, null, null, 68], ['Ética', 2, 1.9, [1, 2.1], [2, 1.1], 68.45],
];
export const CABE = 68.8;
const HUMOR = [[0, 'folga'], [8.6, 'feliz'], [10.4, 'folga'], [18.3, 'feliz'], [20.8, 'folga'], [24.4, 'atencao'], [28.1, 'feliz'], [29.6, 'folga'], [35.7, 'atencao'], [AVISO, 'critico'], [40.9, 'folga'], [45.1, 'feliz'], [47.3, 'folga'], [52, 'feliz'], [53.6, 'folga'], [57.5, 'feliz'], [59.5, 'folga'], [65.6, 'atencao'], [CABE, 'feliz'], [71, 'calmo'], [77.6, 'folga'], [80.3, 'feliz']];
const OLHOS = {
  folga: [[0, -58, 0, 0, 0, 58, 154], [0, -58, 0, 0, 0, 58, 154]], feliz: [[-84, 42, 0, -78, 84, 42, 66], [-84, 42, 0, -78, 84, 42, 66]],
  calmo: [[-80, -20, 0, 60, 80, -20, 62], [-80, -20, 0, 60, 80, -20, 62]], atencao: [[-52, -8, 0, 2, 52, 12, 104], [0, -50, 0, 0, 0, 40, 150]], critico: [[0, -6, 0, 0, 0, 6, 232], [0, -6, 0, 0, 0, 6, 232]],
};
const PISCA = [9.9, 13.2, 16.6, 21.7, 25.9, 31.3, 42.4, 49.6, 55.4, 61.6, 64.2, 79.2, 83.4, ...HUMOR.slice(1).map((h) => h[0] - 0.02)];
const abre = () => PISCA.reduce((m, p) => Math.min(m, T > p && T < p + 0.18 ? Math.abs(T - p - 0.08) / 0.1 : 1), 1);

// ---------- mascote ----------
function olhos(x, y, s, sep, ab, lx = 0, ly = 0) {
  let i = 0; while (i < HUMOR.length - 1 && T >= HUMOR[i + 1][0]) i++;
  const a = OLHOS[HUMOR[Math.max(0, i - 1)][1]], b = OLHOS[HUMOR[i][1]], p = i ? bk(seg(HUMOR[i][0], HUMOR[i][0] + 0.26), 1.6) : 1;
  c.strokeStyle = '#fff'; c.lineCap = c.lineJoin = 'round';
  for (let k = 0; k < 2; k++) {
    const v = b[k].map((x, j) => mix(a[k][j], x, p)), ox = x + ((k ? 1 : -1) * sep) / 2 + lx, oy = y + ly, w = v[6] * (0.14 + 0.86 * ab) * s, lg = ((v[6] * s - w) / 2) * (1 - cl(Math.abs(v[4] - v[0]) / 90));
    c.lineWidth = Math.max(0.5, w); c.beginPath(); c.moveTo(ox + v[0] * s - lg, oy + v[1] * s * ab); c.quadraticCurveTo(ox + v[2] * s, oy + v[3] * s * ab, ox + v[4] * s + lg, oy + v[5] * s * ab + 0.01); c.stroke();
  }
}
function bot(x, y, w, o = {}) {
  const s = w / 1255, sq = o.sq || 0;
  c.save(); c.translate(x, y); c.rotate(o.r || 0); c.scale((1 + sq) * (o.sx ?? 1), 1 - sq); c.drawImage(FR, -627 * s, -942 * s, 1255 * s, 1508 * s);
  if (!o.cego) olhos(0, 0, s, 570 * s, o.ab ?? abre(), (o.lx || 0) * 80 * s, (o.ly || 0) * 60 * s);
  c.restore();
}
function nadador(x, y, w, r, sx = 1) {
  const h = (w * 1345) / 1607, n = 60, iw = LA.naturalWidth, ih = LA.naturalHeight, on = (u) => Math.sin(T * 9 - u * 3.6) * w * 0.07 * u * u;
  c.save(); c.translate(x, y); c.rotate(r); c.scale(sx, 1);
  for (let i = 0; i < n; i++) { const u = i / n; c.drawImage(LA, u * iw, 0, Math.min(iw / n + 1.5, iw - u * iw), ih, -w / 2 + u * w, -h / 2 + on(u), w / n + 0.7, h); }
  c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = w * 0.072;
  for (const u of [0.1, 0.31]) { c.beginPath(); c.moveTo(-w / 2 + u * w, h * 0.07); c.lineTo(-w / 2 + u * w, h * 0.07 + w * 0.06); c.stroke(); }
  c.restore();
}

// ---------- água ----------
const ONDAS = [[SALTO, 0.45, 1.7], [12.95, 'I', 1.1], [18.12, 'I', 1.5], [24.35, 'M', 0.8], [28.05, 'M', 0.8], [32.5, 'M', 0.8], ...QUEDAS.map((q, i) => [q, 'I', 0.7 + i * 0.06]), [45.15, 'M', 1.1], [45.95, 'P', 1.2], [CABE, 'M', 1], [78, 'M', 1.3]];
let MX = 0, PX = 0;
function sup(x, y, amp, fase) {
  const e = 390 / Math.min(W, 900); let h = Math.sin(x * 0.017 * e + T * 1.7 + fase) * amp + Math.sin(x * 0.031 * e - T * 1.3 + fase * 2) * amp * 0.45;
  for (const [t, onde, f] of ONDAS) { const d = T - t; if (d > 0 && d < 1.6) { const q = Math.abs(x - (onde === 'I' ? IX : onde === 'M' ? MX : onde === 'P' ? PX : onde * W)) * e; h -= Math.sin(q * 0.075 - d * 15) * 20 * f * Math.exp(-d * 3.1) * Math.exp(-((q - d * 230) ** 2) / 9000); } }
  return y + h * (F === 'cel' ? 1 : 1.25);
}
function agua(y, amp, fase, topo, fundo, alfa = 1) {
  if (y > H + 40) return;
  const g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, topo); g.addColorStop(1, fundo); c.globalAlpha = alfa; c.fillStyle = g; c.beginPath(); c.moveTo(-12, H + 12);
  for (let x = -12; x <= W + 12; x += 7) c.lineTo(x, sup(x, y, amp, fase)); c.lineTo(W + 12, H + 12); c.fill(); c.globalAlpha = 1;
}
function gotas(t0, x, y, n, f, sem) {
  const d = T - t0; if (d < 0 || d > 1.1) return; f *= K ** 0.6;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (rnd(sem + i) - 0.5) * 1.7, v = (230 + rnd(sem + i * 3) * 330) * f, px = x + Math.cos(a) * v * d, py = y + Math.sin(a) * v * d + 620 * d * d; if (py > y + 14) continue; c.fillStyle = i % 7 === 3 ? MG : i % 3 ? '#7F90F0' : '#fff'; c.beginPath(); c.arc(px, py, (2 + rnd(sem + i * 7) * 6) * f * (1 - d * 0.6), 0, 7); c.fill(); }
}
function bolhas(y0, n = 18) {
  c.fillStyle = '#fff';
  for (let i = 0; i < n; i++) { const p = (T * (0.1 + rnd(i) * 0.14) + rnd(i + 40)) % 1, y = H - p * (H - y0); c.globalAlpha = 0.38 * Math.sin(p * Math.PI); c.beginPath(); c.arc(rnd(i + 9) * W + Math.sin(T * 1.6 + i) * 7, y, (1.5 + rnd(i + 3) * 4) * K ** 0.5, 0, 7); c.fill(); }
  c.globalAlpha = 1;
}

// ---------- peças de interface: medidas do celular, desenhadas em torno de (0,0) no topo central ----------
const fonte = (tam, peso = 900) => { c.font = `${peso} ${tam}px Nunito,sans-serif`; };
function txt(s, x, y, tam, cr = AZ, al = 'center', peso = 900) { fonte(tam, peso); c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillStyle = cr; c.fillText(s, x, y); }
const rr = (x, y, w, h, r, cr) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, h / 2)); if (cr) { c.fillStyle = cr; c.fill(); } };
const cartao = (x, y, w, h, r = 28, cr = '#fff') => { c.save(); c.shadowColor = 'rgba(14,26,89,.16)'; c.shadowBlur = 26 * K; c.shadowOffsetY = 10 * K; rr(x, y, w, h, r, cr); c.restore(); };
/** Texto que sobe palavra por palavra e sai junto. */
function sobe(s, t0, t1, x, y, tam, cr = AZ) {
  if (T < t0 || T > t1) return; fonte(tam); const ps = s.split(' '), es = c.measureText(' ').width; let px = x - c.measureText(s).width / 2; const sai = seg(t1 - 0.25, t1);
  ps.forEach((p, i) => { const q = oe(seg(t0 + i * 0.07, t0 + i * 0.07 + 0.5)); fonte(tam); const w = c.measureText(p).width; c.save(); c.beginPath(); c.rect(px - 8, y - tam, w + 16, tam * 1.34); c.clip(); c.globalAlpha = q * (1 - sai); txt(p, px, y + (1 - q) * tam - sai * 12, tam, cr, 'left'); c.restore(); px += w + es; });
}
function numero(x, y, tam, maxw = 340) {
  let i = 0; while (i < SALDO.length - 1 && T >= SALDO[i + 1][0]) i++;
  const prox = SALDO[i + 1]?.[0] ?? 99, f = i ? oe(seg(SALDO[i][0], Math.min(prox, SALDO[i][0] + 0.36))) : 1, vel = Math.sin(Math.PI * f), bate = Math.exp(-Math.max(0, T - SALDO[i][0]) * 9) * 0.07;
  c.save(); c.translate(x, y); c.scale(1 + bate, 1 + bate); c.beginPath(); c.rect(-W, -tam * 0.86, 2 * W, tam * 1.1); c.clip();
  for (const [k, d] of [[i - 1, -f], [i, 1 - f]]) {
    if (k < 0 || Math.abs(d) >= 1) continue; const s = SALDO[k][1]; fonte(tam); const z = Math.min(1, maxw / c.measureText(s).width);
    for (let b = 0; b < 4; b++) { c.globalAlpha = b ? Math.max(0, vel) * 0.14 : 1 - Math.abs(d) * 0.75; txt(s, 0, d * tam * 0.95 + b * vel * 10, tam * z); }
  }
  c.restore(); c.globalAlpha = 1;
}
function dedo(x, y, t0) {
  const ch = oe(seg(t0 - 0.75, t0 - 0.1)), sai = seg(t0 + 0.35, t0 + 0.7); if (T < t0 - 0.75 || sai >= 1) return; const ap = T > t0 - 0.08 && T < t0 + 0.14 ? 0.82 : 1;
  c.save(); c.globalAlpha = ch * (1 - sai); c.translate(x + (1 - ch) * 60, y + (1 - ch) * 90); c.fillStyle = 'rgba(236,21,128,.24)'; c.strokeStyle = MG; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 21 * ap, 0, 7); c.fill(); c.stroke();
  const o = seg(t0, t0 + 0.4); if (o > 0) { c.globalAlpha = (1 - o) * 0.7; c.beginPath(); c.arc(0, 0, 21 + o * 34, 0, 7); c.stroke(); } c.restore();
}
const traco = (cr, l) => { c.strokeStyle = cr; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; };
function certo(x, y, s, cr = '#fff', p = 1) { traco(cr, s * 0.28); c.beginPath(); c.moveTo(x - s * 0.5, y); c.lineTo(x - s * 0.12, y + s * 0.38 * Math.min(1, p * 2)); if (p > 0.5) c.lineTo(mix(x - s * 0.12, x + s * 0.55, p * 2 - 1), mix(y + s * 0.38, y - s * 0.42, p * 2 - 1)); c.stroke(); }
function cadeado(x, y, s, cr) { traco(cr, s * 0.17); c.beginPath(); c.arc(x, y - s * 0.2, s * 0.3, Math.PI, 0); c.lineTo(x + s * 0.3, y); c.moveTo(x - s * 0.3, y - s * 0.2); c.lineTo(x - s * 0.3, y); c.stroke(); rr(x - s * 0.48, y - s * 0.04, s * 0.96, s * 0.68, s * 0.16, cr); }
function pilula(s, x, y, tam, fundo, frente, ic) { fonte(tam); const w = c.measureText(s).width + tam * (ic ? 2.9 : 1.7), h = tam * 2.05; rr(x - w / 2, y - h / 2, w, h, 99, fundo); txt(s, x + (ic ? tam * 0.6 : 0), y + tam * 0.35, tam, frente); ic?.(x - w / 2 + tam * 1.2, y); return w; }
function hachura(x, y, w, h, r, base, linha) { c.save(); rr(x, y, w, h, r, base); c.clip(); c.strokeStyle = linha; c.lineWidth = 2; for (let k = -h; k < w + h; k += 11) { c.beginPath(); c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); c.stroke(); } c.restore(); }
/** Desenha com entrada e saída suaves no referencial da interface. */
function peca(a, b, f, dy = 26) { if (T < a || T > b) return; const e = oe(seg(a, a + 0.55)), s = q2(seg(b - 0.35, b)); c.save(); c.globalAlpha = Math.min(1, e * 1.4) * (1 - s); c.translate(0, (1 - e) * dy - s * 22); f(); c.restore(); }

// ---------- cenas ----------
function mar() { // 0 a 7,6 s
  const g = c.createLinearGradient(0, 0, 0, H * 0.66); g.addColorStop(0, '#C9D3FF'); g.addColorStop(0.55, '#F3DDE9'); g.addColorStop(1, '#FFD9B8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const m = Math.min(W, H * 0.8), sx = W * (F === 'desk' ? 0.72 : 0.7), linha = H * 0.6; brilho(sx, linha, m * 0.75, '#FF8FC4', 0.42); brilho(sx, linha, m * 0.34, '#FFFFFF', 0.75);
  c.fillStyle = '#FFF4E6'; c.beginPath(); c.arc(sx, linha - m * 0.02 - io(seg(0, 7)) * m * 0.05, m * 0.12, 0, 7); c.fill();
  const bw = F === 'cel' ? 290 : F === 'tab' ? 440 : 400, cx = W * (F === 'desk' ? 0.46 : 0.48), z = 1 + 0.06 * io(seg(0, 4.3)); c.save(); c.translate(W / 2, linha); c.scale(z, z); c.translate(-W / 2, -linha);
  agua(linha - 14, 6, 2, '#D9CDF2', PV);
  const s = oe(seg(SALTO - 0.04, SALTO + 1.15)), salta = T > SALTO - 0.04, ini = seg(0.2, SALTO), x = salta ? mix(cx - bw * 0.1, cx, s) : mix(W + bw * 0.6, cx - bw * 0.1, 1 - (1 - ini) ** 1.5), alt = H * (F === 'desk' ? 0.38 : 0.31);
  const tremor = seg(3.6, SALTO) * (salta ? 0 : 1), y = salta ? mix(linha + bw * 0.24, alt, s) : linha + bw * 0.255 - Math.sin(T * 3) * 4 + tremor * bw * 0.16, gira = seg(SALTO + 0.45, SALTO + 0.72);
  if (gira < 0.62) { c.globalAlpha = 1 - seg(0.42, 0.62, gira); nadador(x, y, bw, salta ? mix(0.8, 0.12, s) : 0.03, Math.max(0.5, Math.cos(gira * Math.PI))); c.globalAlpha = 1; }
  agua(linha, 8, 0, '#8FA0F5', AGUA, 0.94); agua(linha + H * 0.12, 8, 4, AGUA, '#24368A', 0.8);
  c.globalAlpha = 0.35; c.fillStyle = '#FFF4E6'; for (let i = 0; i < 9; i++) { const w = (m * 0.2 * (1 - i / 11)) * (0.7 + 0.3 * Math.sin(T * 2 + i * 1.9)); rr(sx - w / 2, linha + 16 + i * i * 1.5 + i * 6, w, 3, 2, '#FFF4E6'); } c.globalAlpha = 1;
  if (!salta) for (let i = 0; i < 10; i++) { const q = i / 10, rx = x + bw * (0.1 + i * 0.075); c.globalAlpha = (1 - q) * 0.75 * seg(0.4, 1) * (1 - tremor); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(rx, sup(rx, linha, 8, 0) - 1, (12 - q * 7) * K ** 0.5, 2.6, 0, 0, 7); c.fill(); }
  c.globalAlpha = 1; gotas(SALTO, cx - bw * 0.1, linha, 44, 1.2, 5); c.restore();
  if (gira >= 0.36) {
    c.globalAlpha = seg(0.36, 0.5, gira); const gg = seg(6.35, 7.6), w = mix(bw * 0.92, Math.max(W, H) * 7, ie(gg)), pl = Math.sin((T - SALTO) * 1.6) * 7;
    bot(mix(cx, W / 2, gg), mix(alt + pl, H * 0.5, io(gg)) + mix(0, H * 0.16, ie(gg)), w, { sx: Math.max(0.5, Math.sin((gira - 0.5) * Math.PI)), r: mix(-0.1, 0, gg) + Math.sin(T * 1.7) * 0.02, cego: gg > 0.72, ab: gg > 0.5 ? Math.max(0.03, 1 - (gg - 0.5) * 6) : undefined, sq: -0.06 * Math.sin(Math.PI * seg(6.2, 6.6)) }); c.globalAlpha = 1;
  }
}
function olhao() { // 7,6 a 10,4 s: o corpo dele é o fundo
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#4459CC'); g.addColorStop(0.5, AGUA); g.addColorStop(1, '#16226E'); c.fillStyle = g; c.fillRect(0, 0, W, H); brilho(W * 0.28, H * 0.2, Math.min(W, H) * 0.7, PV, 0.22);
  if (T > 7.75) olhos(W / 2, H * 0.46, escalaOlhao(), 570 * escalaOlhao() * 0.68, Math.max(0.03, oe(seg(7.8, 8.15)) * abre()), faixa([[0, 0], [8.2, -30, 0.22], [8.45, 26, 0.24], [8.62, 0, 0.2]], oe) * escalaOlhao() * 1.6, 0);
}
const escalaOlhao = () => Math.min(W / 700, H / 1100) * (F === 'desk' ? 1.05 : 1);

const FAIXAS = {
  //          nível da água                    x do mascote        largura do mascote
  cel: { cheio: 0.7, dx: 0.5, w: 150 }, tab: { cheio: 0.745, dx: 0.27, w: 216 }, desk: { cheio: 0.7, dx: 0.235, w: 320 },
};
function mundo() { // 10,4 s em diante: uma água, um mascote, e as peças entram e saem
  const f = FAIXAS[F], n = f.cheio, raso = F === 'cel' ? 0.83 : 0.82, passo = (raso - n) / 8;
  c.fillStyle = cor([[0, FOLGA], [35.65, OURO, 0.4], [36.2, ROSA, 0.2], [40.4, PV, 0.9], [45, FOLGA, 0.5], [53.8, PV, 0.8], [59.8, NEVE, 0.8], [65.6, '#FFE3B0', 0.4], [CABE, FOLGA, 0.5], [70.4, '#A9B6FF', 0.9], [77.3, '#F3DDE9', 0.9]]); c.fillRect(0, 0, W, H);
  brilho(W * 0.85, H * 0.13, Math.min(W, H) * 0.7, '#FFFFFF', 0.4); if (T > 77) brilho(W * 0.72, H * 0.6, Math.min(W, H) * 0.8, '#FFF4E6', 0.8 * seg(77.3, 78.5));
  const nv = H * faixa([[0, 1.12], [10.5, n + 0.04, 1.3], [14.4, raso, 0.9], [18.12, n, 0.8], [24.35, n + passo, 0.45], [28.05, n, 0.45], [32.5, n + passo, 0.45], ...QUEDAS.map((q, i) => [q, n + passo * (i + 2), 0.35]), [40.5, n + 0.01, 1], [44.1, n + passo, 0.4], [47.4, n, 0.6], [59.7, F === 'desk' ? n + 0.06 : 0.8, 0.9], [70.5, -0.12, 1.3], [77.3, F === 'cel' ? 0.72 : 0.7, 1.2]]);
  const crit = io(seg(AVISO + 0.05, AVISO + 0.8)) * (1 - io(seg(40.2, 41))), tr = T > AVISO && T < AVISO + 0.35 ? (1 - (T - AVISO) / 0.35) * 7 : 0, salto = seg(45.15, 45.95), vai = F === 'cel' ? [0.17, 0.83] : F === 'tab' ? [0.14, 0.86] : [0.3, 0.9];
  c.save(); c.translate(Math.sin(T * 95) * tr, Math.cos(T * 83) * tr);
  let w = f.w * faixa([[0, 1], [40.9, F === 'cel' ? 0.66 : 0.6, 0.6], [46.6, 1, 0.8], [53.9, F === 'cel' ? 0.72 : 1, 0.7], [59.7, F === 'cel' ? 0.6 : F === 'tab' ? 0.72 : 1, 0.7], [70.6, 1, 0.8], [77.4, F === 'cel' ? 0.95 : F === 'tab' ? 0.85 : 0.62, 0.8]]) * (1 + crit * 0.22);
  MX = W * faixa([[0, f.dx], [40.6, vai[0], 0.8], [46, vai[1], 0.01], [46.4, f.dx, 1.1], [53.9, F === 'cel' ? 0.8 : F === 'tab' ? 0.17 : f.dx, 0.8], [59.7, F === 'cel' ? 0.8 : F === 'tab' ? 0.2 : f.dx * 0.82, 0.8], [70.6, F === 'cel' ? 0.5 : f.dx, 1], [77.4, 0.5, 1.2]]); PX = W * vai[1];
  let x = MX, y = sup(MX, nv, 5, 0) - w * 0.2 - crit * w * 0.06, r = Math.sin(T * 1.9) * 0.045 * (1 - crit);
  if (T > 45.15 && T < 46.45) { x = mix(W * vai[0], W * vai[1], salto); y -= Math.sin(Math.PI * salto) * H * (F === 'cel' ? 0.56 : F === 'tab' ? 0.46 : 0.38); r = Math.sin(salto * Math.PI * 2) * 0.22; }
  const volta = seg(46.4, 47.5); if (volta > 0 && volta < 1) y += Math.sin(volta * Math.PI) * w * 0.9; // volta por baixo d'água
  const sub = seg(70.7, 71.8) * (1 - seg(77.3, 78.5)); y = mix(y, H * (F === 'cel' ? 0.64 : F === 'tab' ? 0.66 : 0.54) + Math.sin(T * 1.3) * 8, io(sub));
  const chega = seg(10.35, 11.5), wc = mix(Math.max(W, H) * 4.4, w, oe(chega)), yc = mix(H * 0.46, y, io(chega)), xc = mix(W / 2, x, io(chega));
  const ult = [...QUEDAS, 18.12, 24.35, 28.05, 32.5, 45.95, CABE, 78.2].filter((q) => q <= T).sort((a, b) => a - b).pop(), sq = ult ? Math.sin((T - ult) * 20) * Math.exp(-(T - ult) * 6) * 0.11 : 0;
  // olha para onde a ação está
  const paraCa = F === 'cel' ? [0, -1] : [1, -0.35], lx = crit > 0.5 ? 0 : T > 80.9 ? Math.sin(T * 1.4) * 0.5 : paraCa[0] * entre(11, 77, 0.6, 0.4), ly = crit > 0.5 ? -0.4 : paraCa[1] * entre(11, 77, 0.6, 0.4) * (T > 71 ? 0.3 : 0.9);
  agua(nv - 10 * K ** 0.4, 7, 3, '#CDD5FF', '#7F90F0', 0.9);
  if (sub > 0) { c.fillStyle = `rgba(127,144,240,${0.45 * sub})`; c.fillRect(0, 0, W, H); raios(sub); }
  const abrigo = io(seg(74, 75)) * (1 - seg(76.7, 77.3)); if (abrigo) { const R = w * 0.84 * bk(abrigo, 1.2); brilho(xc, yc - w * 0.12, R * 1.5, '#FFFFFF', 0.4 * abrigo); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3 * K ** 0.5; c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(xc, yc - w * 0.12, R, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(xc, yc - w * 0.12, R * 0.86, 3.5, 4.3); c.stroke(); }
  c.save(); c.translate(IX, IY); c.scale(K, K); provas((nv - IY) / K); c.restore(); // o celular fica em pé dentro d'água
  if (chega < 1) { bot(xc, yc, wc, { cego: 1 }); const e0 = escalaOlhao(), s1 = wc / 1255; olhos(xc, yc, Math.min(e0, s1), 570 * Math.min(e0 * 0.68, s1), abre()); }
  else if (salto <= 0 || salto >= 1) bot(x + (crit > 0.3 ? Math.sin(T * 60) * 1.5 : 0), y, w, { r, sq, lx, ly });
  if (sub < 1) agua(nv + 12 * K ** 0.4, 8, 0, '#7F90F0', AGUA, 0.86 * (1 - io(sub)));
  bolhas(Math.max(0, nv + 30), sub > 0 ? 34 : 18);
  gotas(12.95, IX, sup(IX, nv, 4, 0), 20, 0.8, 11); gotas(18.12, IX + 125 * K, sup(IX, nv, 4, 0), 34, 1, 21); QUEDAS.forEach((q, i) => gotas(q, IX + quedaX(i), sup(IX, nv, 4, 0), 14, 0.7, 60 + i * 31)); gotas(45.15, W * vai[0], nv, 18, 0.8, 71); gotas(45.95, W * vai[1], nv, 30, 1, 91); gotas(78.15, MX, nv, 26, 0.9, 41);
  // interface
  c.save(); c.translate(IX, IY); c.scale(K, K); const nvl = (nv - IY) / K; saldo(nvl); regra(); emenda(); grade(); privado(); marca(); c.restore();
  if (salto > 0 && salto < 1) bot(x, y, w, { r, sq: -0.08 * Math.sin(Math.PI * salto) }); // na frente dos dias
  c.restore();
}
const quedaX = (i) => [-105, 95, -70, 118, -112, 60][i] * K;
function raios(p) { c.save(); c.globalAlpha = 0.13 * p; c.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const x = W * (0.08 + i * 0.22) + Math.sin(T * 0.5 + i) * 20; c.beginPath(); c.moveTo(x, -10); c.lineTo(x + W * 0.06, -10); c.lineTo(x + W * 0.2, H); c.lineTo(x + W * 0.02, H); c.fill(); } c.restore(); }

function saldo(nvl) { // cenas 2 a 5: do limite ao aviso
  peca(10.9, 14.7, () => { txt('Farmacologia I', 0, 22, 23); });
  if (T > 11.1 && T < 12.95) { const e = bk(seg(11.1, 11.5), 1.6), d = q2(seg(12.35, 12.95)); c.save(); c.translate(0, mix(130, nvl, d)); c.rotate(d * 0.16); c.scale(e, e); pilula('limite: 25%', 0, 0, 40, AZ, '#fff'); c.restore(); }
  sobe('saldo', 13.35, 14.75, 0, 150, 96);
  // 64h se parte em quatro
  peca(14.8, 40.7, () => txt('Farmacologia I', 0, 22, 23));
  peca(14.8, 18.05, () => { txt('horas de aula no semestre', 0, 48, 16, AZ, 'center', 700); txt('64h', 0, 172, 140); });
  if (T > 16.1 && T < 18.4) for (let i = 0; i < 4; i++) { const p = bk(seg(16.1 + i * 0.09, 16.45 + i * 0.09), 1.4), u = i === 3, d = u ? q2(seg(17.65, 18.12)) : 0, al = u ? 1 : 1 - seg(17.9, 18.3); if (u && T > 18.14) continue; const ac = u ? oe(seg(17.2, 17.5)) : 0; c.save(); c.globalAlpha = cl(p) * al; c.translate(-125 + i * 83.3, mix(224, nvl, d) - ac * 8 * (1 - d)); c.scale(p * (1 + ac * 0.08), p * (1 + ac * 0.08)); rr(-39, -24, 78, 48, 16, u ? (ac > 0.4 ? MG : AZ) : 'rgba(14,26,89,.5)'); txt('16h', 0, 8, 22, '#fff'); c.restore(); }
  peca(18.05, 40.7, () => { txt('você ainda pode faltar', 0, 48, 17, AZ, 'center', 700); numero(0, 172, 142); });
  peca(19.6, 22.6, () => { const l = [['Imunologia', '8h'], ['Semiologia', '24h'], ['Psicologia', '8h']].slice(0, F === 'cel' ? 2 : 3), w = F === 'cel' ? 158 : 118, g = 10; l.forEach(([a, b], i) => { const p = bk(seg(19.6 + i * 0.13, 20 + i * 0.13), 1.5), x = (i - (l.length - 1) / 2) * (w + g); if (p <= 0) return; c.save(); c.translate(x, 238); c.scale(p, p); cartao(-w / 2, -28, w, 72, 20); txt(a, -w / 2 + 15, -2, F === 'cel' ? 15 : 14, CINZA, 'left', 700); txt(b, -w / 2 + 15, 29, 25, AZ, 'left'); certo(w / 2 - 24, 19, 14, MG, seg(20 + i * 0.13, 20.3 + i * 0.13)); c.restore(); }); });
  // faltou, errou
  peca(22.5, 29.9, () => {
    const feito = T > 24.35 && T < 28.05; c.translate(0, 14); cartao(-165, 194, 330, 108); txt('Farmacologia I', -143, 226, 19, AZ, 'left'); txt('Hoje · 8h às 10h', -143, 247, 15, CINZA, 'left', 700);
    const ap = (t) => (T > t - 0.08 && T < t + 0.12 ? 0.95 : 1), z = ap(24.3) * ap(28); c.save(); c.translate(0, 274); c.scale(z, z);
    if (feito) { rr(-143, -16, 286, 34, 17, '#FFE1EF'); certo(-122, 0, 12, '#C70F69', seg(24.4, 24.7)); txt('Falta registrada', -104, 6, 15, '#C70F69', 'left'); txt('Desfazer', 126, 6, 15, AZ, 'right'); rr(64, 10, 62, 2, 1, AZ); } else { rr(-143, -16, 286, 34, 17, AZ); txt('Faltei', 0, 6, 17, '#fff'); } c.restore();
    dedo(0, 276, 24.3); dedo(96, 278, 28);
  });
  peca(30, 34.2, () => { // volta uma semana
    const d = io(seg(30.7, 31.5)); c.translate(0, 14); cartao(-165, 194, 330, 108); txt(d < 0.5 ? 'Esta semana' : 'Semana passada', 0, 222, 16, CINZA, 'center', 700); c.save(); rr(-158, 230, 316, 66, 20); c.clip();
    for (let s = 0; s < 2; s++) ['seg', 'ter', 'qua', 'qui', 'sex'].forEach((n, i) => { const x = -124 + i * 62 + (s ? 0 : -320) + d * 320, num = (s ? 16 : 9) + i, alvo = !s && i === 2, m = alvo && T > 32.5; if (Math.abs(x) > 200) return; if (alvo) { rr(x - 26, 233, 52, 58, 18, m ? AZ : '#EEF0F6'); } txt(n, x, 253, 14, m ? '#fff' : CINZA, 'center', 700); txt(String(num), x, 275, 19, m ? '#fff' : AZ); if (m) { const p = bk(seg(32.5, 32.8), 2.4); c.fillStyle = '#FF8FC4'; c.beginPath(); c.arc(x, 284, 3.6 * p, 0, 7); c.fill(); } }); c.restore(); dedo(0, 262, 32.45);
  });
  QUEDAS.forEach((q, i) => { const g = seg(q - 0.4, q); if (T < q - 0.4 || T > q) return; c.save(); c.translate(quedaX(i) / K, mix(-200, nvl, q2(g))); c.rotate((i % 2 ? 1 : -1) * mix(0.5, 0.08, g)); rr(-62, -25, 124, 50, 25, '#fff'); c.fillStyle = MG; c.beginPath(); c.arc(-40, 0, 6, 0, 7); c.fill(); txt('Faltei 2h', 10, 6.5, 18); c.restore(); });
  if (F !== 'cel') peca(37.9, 40.6, () => [['Farmacologia I', '2h', 1], ['Imunologia', '6h'], ['Semiologia', '20h']].forEach(([a, b, al], i) => { const p = bk(seg(37.9 + i * 0.1, 38.3 + i * 0.1), 1.5), x = (i - 1) * 134; if (p <= 0) return; c.save(); c.translate(x, 292); c.scale(p, p); cartao(-62, -26, 124, 62, 18, al ? AZ : '#fff'); txt(a, -48, -3, 13.5, al ? '#fff' : CINZA, 'left', 700); txt(b, -48, 23, 22, al ? ROSA : AZ, 'left'); c.restore(); }));
  sobe('Só mais 1 aula', 37.35, 40.6, 0, 240, 42);
}
function emenda() { // 41 a 47 s
  peca(40.9, 47.2, () => {
    { const g = c.globalAlpha; c.globalAlpha = g * (1 - seg(44.95, 45.2) + seg(46.1, 46.4)); txt('Emendar o feriado?', 0, 24, 27); c.globalAlpha = g; } const dias = [['qui', 'feriado'], ['sex', ''], ['sáb', ''], ['dom', '']];
    dias.forEach(([n, s], i) => { const p = bk(seg(41.1 + i * 0.09, 41.5 + i * 0.09), 1.4), x = -126 + i * 84, on = i === 1 && T > 44.05; if (p <= 0) return; c.save(); c.translate(x, 100); c.scale(p, p); const lig = T > 45.1 ? oe(seg(45.2 + i * 0.15, 45.5 + i * 0.15)) : 0; c.translate(0, -Math.sin(Math.PI * seg(45.2 + i * 0.15, 45.6 + i * 0.15)) * 8);
      if (i === 0) hachura(-38, -48, 76, 96, 22, '#fff', '#D5DBF0'); else cartao(-38, -48, 76, 96, 22, on ? AZ : lig > 0.5 ? '#E3F4EB' : '#fff'); txt(n, 0, -8, 20, on ? '#fff' : AZ); txt(on ? 'falta' : i > 1 ? 'livre' : i === 1 ? '2 aulas' : s, 0, 18, 14, on ? PV : CINZA, 'center', 700); c.restore(); });
    dedo(-42, 104, 44);
    if (T > 44.2) { const p = oe(seg(44.2, 44.7)); c.globalAlpha *= p; txt('Farmacologia I', -165 + 8, 194, 17, AZ, 'left', 800); txt('16h', 62, 194, 17, CINZA, 'left', 700); txt('→', 103, 194, 17, CINZA, 'left', 700); txt('14h', 126, 194, 17, AZ, 'left'); }
    if (T > 44.75) { const p = bk(seg(44.75, 45.1), 2.2); c.save(); c.translate(0, 250); c.scale(p, p); pilula('Pode', 0, 0, 31, AZ, '#fff', (x, y) => certo(x, y, 24, FOLGA, seg(44.95, 45.25))); c.restore(); }
  });
}
function regra() { // 47,4 a 54 s
  peca(47.5, 54.1, () => {
    txt('Farmacologia I', 0, 22, 23); txt('você ainda pode faltar', 0, 48, 17, AZ, 'center', 700); numero(0, 168, 132, 320); c.translate(0, 12); cartao(-165, 198, 330, 98); txt('Regra do professor', 0, 228, 15, CINZA, 'center', 700);
    const v = io(seg(51, 51.5)), ed = seg(50.5, 50.8) * (1 - seg(51.8, 52.2)); fonte(22); const a = 'Posso faltar ', la = c.measureText(a).width, ls = [c.measureText('25% de 64h').width, c.measureText('3 vezes').width], lb = mix(ls[0], ls[1], v), x0 = -(la + lb + 24) / 2; txt(a, x0, 268, 22, AZ, 'left');
    rr(x0 + la, 244, lb + 24, 35, 12, ed > 0 ? '#FFE1EF' : '#E8ECFF'); if (ed > 0) { c.globalAlpha *= ed; c.strokeStyle = MG; c.lineWidth = 2.5; rr(x0 + la, 244, lb + 24, 35, 12); c.stroke(); c.globalAlpha /= ed; }
    c.save(); rr(x0 + la, 244, lb + 24, 35, 12); c.clip(); txt('25% de 64h', x0 + la + 12, 268 - v * 36, 22, AZ, 'left'); txt('3 vezes', x0 + la + 12, 304 - v * 36, 22, '#C70F69', 'left'); c.restore();
  });
}
function provas(nvl) { // 54 a 60 s
  const px = F === 'cel' ? -38 : F === 'tab' ? 30 : 10, alto = F === 'cel' ? 600 : 560, larg = 236;
  peca(54, 60.1, () => {
    cartao(px - larg / 2, 0, larg, alto, 40, AZ); const g = c.createLinearGradient(0, 0, 0, alto); g.addColorStop(0, '#DCE2FF'); g.addColorStop(1, '#F7D9E8'); rr(px - larg / 2 + 8, 8, larg - 16, alto - 16, 33, g); rr(px - 30, 18, 60, 15, 8, AZ);
    txt('terça, 24 de novembro', px, 66, 13.5, AZ, 'center', 700); txt('7:30', px, 116, 52);
    [['Farmacologia I', 'Prova 1 · amanhã, 8h'], ['Imunologia', 'Entrega · quinta'], ['Semiologia', 'Prova 2 · sexta, 10h']].forEach(([a, b], i) => { const t = NOTIFICA[i], p = seg(t - 0.75, t); if (p <= 0) return; const e = io(p), y = mix(nvl + 40, 162 + i * 66, e), x = px + Math.sin(e * Math.PI) * (i % 2 ? 62 : -62), raio = mix(29, 18, seg(0.6, 1, p)), w = mix(58, 200, io(seg(0.62, 1, p))), am = T > t ? Math.sin((T - t) * 24) * Math.exp(-(T - t) * 8) * 0.05 : 0; c.save(); c.translate(x, y); c.scale(1 + am, 1 - am); cartao(-w / 2, -28, w, 56, raio, '#fff'); if (p < 0.7) { c.fillStyle = MG; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); } else { c.globalAlpha *= seg(0.75, 1, p); rr(-88, -16, 32, 32, 10, AZ); sino(-72, 0, 15, T > t ? Math.sin((T - t) * 22) * Math.exp(-(T - t) * 3) * 0.4 : 0); txt(a, -46, -3, 14, AZ, 'left'); txt(b, -46, 14, 12.5, CINZA, 'left', 700); } c.restore(); });
  }, 60);
}
function sino(x, y, s, r) { c.save(); c.translate(x, y - s * 0.4); c.rotate(r); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-s * 0.5, s * 0.75); c.quadraticCurveTo(-s * 0.36, s * 0.5, -s * 0.36, s * 0.15); c.arc(0, s * 0.12, s * 0.36, Math.PI, 0); c.quadraticCurveTo(s * 0.36, s * 0.5, s * 0.5, s * 0.75); c.fill(); c.beginPath(); c.arc(0, s * 0.88, s * 0.13, 0, 7); c.fill(); c.restore(); }
function grade() { // 60 a 70,6 s
  const cel = F === 'cel', nc = cel ? 3 : 5, larg = cel ? 330 : 420, cw = (larg - 20) / nc, uh = cel ? 78 : 74, topo = 78, alt = uh * 4 + 20;
  peca(60.3, 70.6, () => {
    txt('Próximo semestre', 0, 24, 27); cartao(-larg / 2, 44, larg, alt + 44, 30);
    ['seg', 'ter', 'qua', 'qui', 'sex'].slice(0, nc).forEach((n, i) => { const x = -larg / 2 + 10 + i * cw; txt(n, x + cw / 2, 66, 14.5, CINZA, 'center', 700); hachura(x + 3, topo, cw - 6, alt, 15, '#F0F2F8', '#E2E6F1'); });
    GRADE.forEach(([n, k, h, pc, pl, t, mc, ml, tm], i) => {
      const p = seg(t - 0.38, t); if (p <= 0) return; const de = cel ? pc : pl, para = tm && (cel ? mc : ml), v = para ? io(seg(tm, tm + 0.5)) : 0, some = tm && !para ? seg(tm, tm + 0.35) : 0; if (some >= 1) return;
      const hh = h * uh - 6, bate = T > 65.55 && T < 67.75 && (i === 1 || i === 4), px = -larg / 2 + 13 + mix(de[0], para ? para[0] : 0, v) * cw, x = i === 4 && !para ? px : px, y = topo + 3 + mix(de[1], para ? para[1] : 0, v) * uh, a = T - t, am = a > 0 ? Math.sin(a * 24) * Math.exp(-a * 8) * 0.1 : 0, tre = bate ? Math.sin(T * 48) * Math.exp(-(T - 65.55) * 2.2) * 5 : 0, desl = i === 4 ? 11 * (1 - v) : 0, w = cw - 6;
      c.save(); c.translate(x + w / 2 + tre * (i === 4 ? 1 : -1) + desl, mix(-420, y + hh + desl, q2(p)) - Math.sin(v * Math.PI) * 26 - some * 40); c.globalAlpha *= 1 - some; c.scale(1 + am, 1 - am); rr(-w / 2, -hh, w, hh, 16, [AZ, AGUA, PV, OURO][k]);
      if (bate) { c.strokeStyle = MG; c.lineWidth = 3.5; rr(-w / 2 + 1, -hh + 1, w - 2, hh - 2, 15); c.stroke(); } const cr = k > 1 ? AZ : '#fff'; txt(n, 0, -hh + 25, cel ? 17 : 14.5, cr); if (k === 3) cadeado(0, -hh / 2 + 12, 24, AZ); c.restore();
    });
    const sinal = (s, a, b, x, y, cr, f) => { if (T < a || T > b) return; const p = bk(seg(a, a + 0.3), 2) * (1 - seg(b - 0.2, b)); c.save(); c.translate(x, y); c.scale(p, p); pilula(s, 0, 0, 17, cr, f); c.restore(); };
    sinal('bate horário', 65.65, 67.75, -larg / 2 + 10 + cw * 1.5, topo + (cel ? 1 : 0.95) * uh, '#C70F69', '#fff'); sinal('falta pré-requisito', 66.5, 68.1, -larg / 2 + 10 + cw * (cel ? 1.5 : 2.5), topo + (cel ? 3.75 : 2.75) * uh, '#fff', AZ);
    if (T > CABE) { const p = bk(seg(CABE, CABE + 0.35), 2.2); c.save(); c.translate(0, topo + alt + 8); c.scale(p, p); pilula('Tudo encaixa', 0, 0, 20, AZ, '#fff', (x, y) => certo(x, y, 16, FOLGA, seg(CABE + 0.15, CABE + 0.4))); c.restore(); }
  }, 60);
}
function privado() { // 70,6 a 77,4 s
  peca(71.2, 77.3, () => {
    const corta = oe(seg(71.9, 72.2)), y0 = 40, sec = seg(74.3, 74.8); traco(AZ, 7); c.globalAlpha *= 1; for (let i = 1; i < 4; i++) { const g = c.globalAlpha; c.globalAlpha = g * (1 - corta * 0.6); c.beginPath(); c.arc(0, y0 + 22, i * 17, -Math.PI * 0.75, -Math.PI * 0.25); c.stroke(); c.globalAlpha = g; } c.fillStyle = AZ; c.beginPath(); c.arc(0, y0 + 20, 5, 0, 7); c.fill();
    if (corta) { traco('#A9B6FF', 16); c.beginPath(); c.moveTo(-34, y0 - 38); c.lineTo(mix(-34, 34, corta), mix(y0 - 38, y0 + 30, corta)); c.stroke(); traco(MG, 7); c.stroke(); }
    cartao(-165, 98, 330, 116); txt('Farmacologia I', -143, 132, 18, AZ, 'left'); txt('14h', -143, 184, 46, AZ, 'left');
    const chip = (s, a, b, ic) => { if (T < a || T > b) return; const p = bk(seg(a, a + 0.35), 1.7) * (1 - seg(b - 0.2, b)); c.save(); fonte(15); const w = c.measureText(s).width + 43; c.translate(143 - w / 2, 170); c.scale(p, p); pilula(s, 0, 0, 15, '#E8ECFF', AZ, ic); c.restore(); };
    chip('Guardado aqui', 72.4, 74.4, (x, y) => certo(x, y, 13, AZ)); chip('Só na sua conta', 74.45, 99, (x, y) => cadeado(x - 1, y - 3, 14, AZ));
    // olhares de fora encontram o saldo coberto
    if (sec > 0) [-1, 1].forEach((l) => { const x = l * 122, p = bk(sec, 1.5); c.save(); c.translate(x, 268); c.scale(p, p); cartao(-46, -26, 92, 52, 20, 'rgba(255,255,255,.72)'); txt('colega', 0, -5, 13, CINZA, 'center', 700); for (let i = 0; i < 3; i++) { c.fillStyle = AZ; c.beginPath(); c.arc(-13 + i * 13, 10, 3.6, 0, 7); c.fill(); } c.restore(); });
  });
}
function marca() { // 77,4 s ao fim
  if (T < 78.2) return; const tam = 92; fonte(tam); const pal = 'Faltei', wt = c.measureText(pal).width, x0 = -(wt + 22) / 2, by = 92; let x = x0;
  [...pal].forEach((l, i) => { const p = seg(78.5 + i * 0.07, 78.95 + i * 0.07), q = bk(p, 2); c.globalAlpha = cl(p * 4); txt(l, x, by + (1 - q) * 70, tam, AZ, 'left'); x += c.measureText(l).width; }); c.globalAlpha = 1;
  const g = T - PONTO; if (g > -0.4) { const y = g < 0 ? mix(-160, by - 11, q2(seg(PONTO - 0.4, PONTO))) : by - 11 - Math.abs(Math.sin(g * 11)) * 56 * Math.exp(-g * 5.5), am = g > 0 ? Math.exp(-g * 12) * 0.4 : -0.25; c.save(); c.translate(x0 + wt + 14, y); c.scale(1 + am, 1 - am); c.fillStyle = MG; c.beginPath(); c.arc(0, 0, 11.5, 0, 7); c.fill(); c.restore(); }
  sobe('Quanto ainda dá para faltar?', 80.4, 99, 0, 130, 21);
  const nl = F === 'cel' ? 4 : 8, d = F === 'cel' ? 76 : F === 'tab' ? 58 : 66, r = F === 'cel' ? 30 : F === 'tab' ? 25 : 29;
  for (let i = 0; i < 8; i++) { const t = 81.4 + i * 0.09, p = seg(t, t + 0.9); if (p <= 0) continue; const e = bk(p, 1.1), col = i % nl, lin = Math.floor(i / nl), px = (col - (nl - 1) / 2) * d + Math.sin(T * 1.5 + i) * 2, py = mix(560, 186 + lin * 72, e) + Math.sin(T * 1.8 + i * 1.3) * 2.5; c.globalAlpha = cl(p * 3); cartao(px - r, py - r, r * 2, r * 2, r, '#fff'); txt(`${i + 1}º`, px, py + r * 0.27, r * 0.78, AZ); c.globalAlpha = 1; }
}

// ---------- luz, grão e quadro ----------
function brilho(x, y, r, cr, a) { const g = c.createRadialGradient(x, y, 0, x, y, r), k = hx(cr); g.addColorStop(0, `rgba(${k},${a})`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
const grao = document.createElement('canvas'); grao.width = grao.height = 160;
{ const g = grao.getContext('2d'), d = g.createImageData(160, 160); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = rnd(i) * 255; d.data[i + 3] = 24; } g.putImageData(d, 0, 0); }

/** Formato pela proporção da tela; as medidas internas não dependem do número de pixels. */
export function formato(w, h) {
  const r = w / h; if (r < 0.62) return { F: 'cel', W: 390, H: 390 / r }; if (r < 1.42) return r < 1 ? { F: 'tab', W: 820, H: 820 / r } : { F: 'tab', W: 960 * r, H: 960 }; return { F: 'desk', W: 900 * r, H: 900 };
}
export function pinta(ctx, w, h, t) {
  c = ctx; T = t; ({ F, W, H } = formato(w, h));
  // a interface cabe entre os botões do topo e a água, em qualquer altura
  K = F === 'cel' ? Math.min(1.08, (H - 262) / 560) : F === 'tab' ? Math.min(W / 510, H / 640) : Math.min(1.62, W / 860); IX = W * (F === 'cel' ? 0.5 : F === 'tab' ? 0.54 : 0.635); IY = F === 'cel' ? Math.max(80, H * 0.105) : H * (F === 'tab' ? 0.085 : 0.095);
  if (T > 77.4 && F !== 'cel') IX = mix(IX, W / 2, io(seg(77.4, 78.2)));
  c.setTransform(w / W, 0, 0, h / H, 0, 0); c.globalAlpha = 1; if (T < CENAS[1]) mar(); else if (T < 10.35) olhao(); else mundo();
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'soft-light'; c.fillStyle = c.createPattern(grao, 'repeat'); c.save(); const n = Math.floor(T * 12) * 53; c.translate((n % 160) - 160, ((n * 7) % 160) - 160); c.fillRect(0, 0, w + 320, h + 320); c.restore(); c.globalCompositeOperation = 'source-over';
}
