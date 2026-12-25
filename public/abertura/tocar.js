import { pinta, pronto } from './cena.js';
import { CENAS, FALAS, FIM } from './marcos.js';
import { mesa, trilha } from './som.js';
const $ = (id) => document.getElementById(id), cv = $('c'), ctx = cv.getContext('2d'), q = new URLSearchParams(location.search);
const CAPA = 3.1, PARADO = new URLSearchParams(location.search).has('parado');
/** Um quadro por cena para quem desligou as animações: o texto e a voz seguem iguais. */
const QUADROS = [5.4, 13.9, 21, 29.2, 39, 45.12, 53, 58.8, 70, 76, 84.5];
let pintado = '', carga, t = 0, rodando = false, comSom = false, ax, voz, fundo, base = 0;
$('linha').innerHTML = CENAS.map(() => '<i></i>').join('');
const partes = [...$('linha').children];
const quadro = () => {
  const d = Math.min(2, devicePixelRatio || 1), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const k = CENAS.findLastIndex((x) => t >= x); if (!PARADO) pinta(ctx, w, h, t); else if (pintado !== `${k} ${w} ${h}`) { pintado = `${k} ${w} ${h}`; pinta(ctx, w, h, QUADROS[Math.max(0, k)]); }
  const i = FALAS.findLastIndex((f) => t >= f[0] - 0.05), f = FALAS[i], fim = f && Math.min(FALAS[i + 1]?.[0] - 0.05 || 99, f[0] + f[2] - f[1] + 1.2);
  const s = f && t < fim ? f[3] : ''; if ($('fala').textContent !== s) $('fala').textContent = s;
  partes.forEach((p, k) => p.style.setProperty('--p', Math.max(0, Math.min(1, (t - CENAS[k]) / ((CENAS[k + 1] ?? FIM) - CENAS[k])))));
};
const agora = () => (comSom ? ax.currentTime - (ax.outputLatency || 0) : performance.now() / 1000) - base;
function laco() { if (!rodando) return; t = Math.max(0, Math.min(FIM, agora())); fundo?.ate(t + 1.2); quadro(); if (t >= FIM) return sair(); requestAnimationFrame(laco); }
const icone = () => { $('pausa').setAttribute('aria-label', rodando ? 'Pausar' : 'Continuar'); $('pausa').querySelector('path').setAttribute('d', rodando ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'); };
/** Com som, quem para é o relógio do áudio: voz, música e efeitos congelam juntos. */
function parar() { rodando = false; ax?.suspend(); icone(); }
function seguir() { if (comSom) ax.resume(); else base = performance.now() / 1000 - t; rodando = true; icone(); requestAnimationFrame(laco); }
function sair() { parar(); ax?.close(); ax = fundo = null; comSom = false; if (parent !== window) parent.postMessage('faltei-fim', location.origin); else { t = 0; $('inicio').hidden = $('titulo').hidden = false; $('linha').hidden = $('pausa').hidden = true; t = CAPA; quadro(); $('fala').textContent = ''; } }
const lerVoz = () => fetch('voz.mp3').then((r) => r.arrayBuffer());
function avisar(s) { $('aviso').textContent = s; $('aviso').hidden = !s; if (s) setTimeout(() => { $('aviso').hidden = true; }, 6000); }
async function comecar(som) {
  $('inicio').hidden = $('titulo').hidden = true; $('linha').hidden = $('pausa').hidden = false; t = 0;
  if (som && navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhone: toca mesmo com a chave no silencioso
  if (som) try { ax = new (window.AudioContext || window.webkitAudioContext)(); await ax.resume(); voz ??= await Promise.race([(carga ??= lerVoz()).then((b) => ax.decodeAudioData(b)), new Promise((_, x) => setTimeout(x, 3000))]); const z = ax.currentTime + 0.12, k = mesa(ax), f = ax.createBufferSource(); f.buffer = voz; f.connect(k); f.start(z); if (!PARADO) { fundo = trilha(ax, k, z); fundo.ate(1.2); } base = z; comSom = true; } catch { comSom = false; carga = null; ax?.close(); ax = null; avisar('A voz não carregou. O filme segue com legenda.'); }
  seguir();
}
$('som').onclick = () => comecar(true); $('mudo').onclick = () => comecar(false); $('pular').onclick = sair; $('pausa').onclick = () => (rodando ? parar() : seguir());
addEventListener('keydown', (e) => { if (e.key === 'Escape') sair(); if (e.key === ' ' && !$('pausa').hidden && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('pausa').click(); } });
document.addEventListener('visibilitychange', () => document.hidden && rodando && parar());
addEventListener('resize', () => !rodando && quadro());
/** Para fotografar e testar: qualquer instante. */
window.__abertura = { em(x) { t = x; $('inicio').hidden = $('titulo').hidden = true; $('linha').hidden = $('pausa').hidden = false; quadro(); } };
await pronto(); if (q.has('t')) window.__abertura.em(+q.get('t')); else { t = CAPA; quadro(); $('fala').textContent = ''; }
if (parent !== window) parent.postMessage('faltei-pronto', location.origin);
document.documentElement.dataset.pronto = '1';
carga = lerVoz(); carga.catch(() => { carga = null; }); // adianta a voz enquanto a pessoa escolhe
