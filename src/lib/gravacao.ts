import { recusado } from '../utils/reserva';

/**
 * Gravação sem espera. O Firestore já mostra a mudança na hora e guarda a fila no
 * aparelho; a promessa dele só termina quando o servidor responde. Aqui a tela é
 * liberada logo, e uma recusa tardia vira aviso visível em vez de sumir.
 */
export interface EstadoGravacao {
  pendentes: number;
  erro: string | null;
}

const ESPERA_MS = 400;
let estado: EstadoGravacao = { pendentes: 0, erro: null };
const ouvintes = new Set<() => void>();

function mudar(parte: Partial<EstadoGravacao>) {
  estado = { ...estado, ...parte };
  ouvintes.forEach((avisar) => avisar());
}

export const lerGravacao = () => estado;
export function assinarGravacao(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}
export const limparErroGravacao = () => mudar({ erro: null });

/**
 * Resolve quando o servidor confirma ou após `esperaMs`. Rejeita só se a recusa vier antes disso.
 * Com `guardar`, uma recusa por permissão não vira erro: quem chamou guarda a mudança no aparelho.
 */
export async function gravar(
  envio: Promise<unknown>,
  { esperaMs = ESPERA_MS, guardar }: { esperaMs?: number; guardar?: () => void } = {}
): Promise<void> {
  mudar({ pendentes: estado.pendentes + 1, erro: null });
  const acompanhada = envio.then(
    () => mudar({ pendentes: estado.pendentes - 1 }),
    (causa: unknown) => {
      if (guardar && recusado(causa)) {
        guardar();
        mudar({ pendentes: estado.pendentes - 1 });
        return;
      }
      mudar({
        pendentes: estado.pendentes - 1,
        erro:
          recusado(causa)
            ? 'O servidor recusou a última mudança, e ela foi desfeita. Avise quem cuida do app.'
            : 'Não deu para salvar a última mudança, e ela foi desfeita. Tente de novo.',
      });
      throw causa;
    }
  );
  acompanhada.catch(() => {});
  let relogio: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<void>((resolve) => {
    relogio = setTimeout(resolve, esperaMs);
  });
  try {
    await Promise.race([acompanhada, limite]);
  } finally {
    clearTimeout(relogio);
  }
}
