// Monta public/abertura/voz.mp3: cada fala da gravação no seu marco. Precisa do ffmpeg.
// Uso: node scripts/abertura-voz.mjs ../assets/narracao/tomada-1.wav
import { execFileSync } from 'node:child_process';
import { FALAS, FIM } from '../public/abertura/marcos.js';
const filtros = FALAS.map(([t, a, b], i) => {
  const d = b - a;
  return `[0:a]atrim=${a}:${b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=${(d - 0.05).toFixed(3)}:d=0.05,adelay=${Math.round(t * 1000)}[v${i}]`;
});
const junta = `${FALAS.map((_, i) => `[v${i}]`).join('')}amix=inputs=${FALAS.length}:normalize=0,apad=whole_dur=${FIM},atrim=0:${FIM},highpass=f=70,loudnorm=I=-17:TP=-2:LRA=9,aresample=24000[s]`;
execFileSync(
  'ffmpeg',
  ['-y', '-loglevel', 'error', '-i', process.argv[2], '-filter_complex', [...filtros, junta].join(';'), '-map', '[s]', '-ac', '1', '-b:a', '56k', 'public/abertura/voz.mp3'],
  { stdio: 'inherit' }
);
