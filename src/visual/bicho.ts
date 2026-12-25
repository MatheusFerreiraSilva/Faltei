import { parado } from './movimento';

export type Humor = 'folga' | 'programado' | 'atencao' | 'critico' | 'sem_aula';

/** Um traço por olho: três pontos da curva e a espessura. Regras em docs/MOTION.md. */
type Olho = [number, number, number, number, number, number, number];
export const OLHOS: Record<Humor, [Olho, Olho]> = {
  folga: [[0, -58, 0, 0, 0, 58, 154], [0, -58, 0, 0, 0, 58, 154]],
  programado: [[-82, -22, 0, 72, 82, -22, 62], [-82, -22, 0, 72, 82, -22, 62]],
  atencao: [[-52, -8, 0, 2, 52, 12, 104], [0, -50, 0, 0, 0, 40, 150]],
  critico: [[0, -6, 0, 0, 0, 6, 232], [0, -6, 0, 0, 0, 6, 232]],
  sem_aula: [[-84, 42, 0, -78, 84, 42, 66], [-84, 42, 0, -78, 84, 42, 66]],
};
export const CENTROS = [[342, 942], [912, 942]] as const;

const olhar = [0, 0];
window.addEventListener(
  'pointermove',
  (e) => {
    olhar[0] = Math.max(-1, Math.min(1, (e.clientX - innerWidth * 0.7) / 320));
    olhar[1] = Math.max(-1, Math.min(1, (e.clientY - 220) / 320));
  },
  { passive: true }
);

/** Física do mascote. O corpo fica em camada própria e só os olhos são redesenhados. */
export class Bicho {
  private humorAtual: Humor;
  private v: number[][];
  private vel = [Array(7).fill(0), Array(7).fill(0)] as number[][];
  private olha = [0, 0];
  private pulo = 0;
  private vp = 0;
  private pisca = 9;
  private prox = 1.5;
  private ultimoOlho = '';
  private ultimoRosto = '';

  constructor(
    private corpo: HTMLElement,
    private rosto: SVGGElement,
    humor: Humor
  ) {
    this.humorAtual = humor;
    this.v = OLHOS[humor].map((e) => [...e]);
    this.quadro(0);
  }

  humor(h: Humor) {
    if (h === this.humorAtual) return;
    this.humorAtual = h;
    if (parado()) this.assenta();
    else {
      this.vp += 2.2;
      this.pisca = 0;
    }
  }

  reage(forca = 4) {
    if (parado()) return;
    this.vp += forca;
    this.pisca = 0;
  }

  /** Vai direto para a pose, sem movimento. */
  assenta() {
    this.v = OLHOS[this.humorAtual].map((e) => [...e]);
    this.pulo = 0;
    this.vp = 0;
    this.pisca = 9;
    this.olha = [0, 0];
    this.quadro(0);
  }

  passo(d: number) {
    const alvo = OLHOS[this.humorAtual];
    for (let k = 0; k < 2; k += 1)
      for (let i = 0; i < 7; i += 1) {
        this.vel[k][i] += ((alvo[k][i] - this.v[k][i]) * 260 - this.vel[k][i] * 24) * d;
        this.v[k][i] += this.vel[k][i] * d;
      }
    this.vp += (-this.pulo * 190 - this.vp * 11) * d;
    this.pulo += this.vp * d;
    for (let i = 0; i < 2; i += 1) this.olha[i] += (olhar[i] - this.olha[i]) * Math.min(1, d * 9);
    this.pisca += d;
    this.prox -= d;
    if (this.prox < 0) {
      this.pisca = 0;
      this.prox = 2 + Math.random() * 3.5;
    }
  }

  quadro(t: number) {
    const p = this.pisca;
    const ab = Math.max(0.02, p < 0.09 ? 1 - p / 0.09 : p < 0.2 ? (p - 0.09) / 0.11 : 1);
    const chave = this.v.flat().map(Math.round).join() + Math.round(ab * 40);
    if (chave !== this.ultimoOlho) {
      this.ultimoOlho = chave;
      [...this.rosto.children].forEach((o, k) => {
        const v = this.v[k];
        const [x, y] = CENTROS[k];
        const w = v[6] * (0.16 + 0.84 * ab);
        const l = ((v[6] - w) / 2) * (1 - Math.min(1, Math.abs(v[4] - v[0]) / 90));
        o.setAttribute(
          'd',
          `M${x + v[0] - l} ${y + v[1] * ab}Q${x + v[2]} ${y + v[3] * ab} ${x + v[4] + l} ${y + v[5] * ab}`
        );
        o.setAttribute('stroke-width', String(w));
      });
    }
    const quieto = parado();
    const treme = this.humorAtual === 'critico' && !quieto ? Math.sin(t * 46) * 5 : 0;
    const s = (quieto ? 0 : Math.sin(t * 1.9) * 0.012) - this.pulo * 0.22;
    const r = `translate(${Math.round(this.olha[0] * 74 + treme)} ${Math.round(this.olha[1] * 48)})`;
    if (r !== this.ultimoRosto) {
      this.ultimoRosto = r;
      this.rosto.setAttribute('transform', r);
    }
    this.corpo.style.transform = `translateY(${-Math.max(0, this.pulo) * 10}%) rotate(${this.olha[0] * 3}deg) scale(${1 + s},${1 - s})`;
  }
}
