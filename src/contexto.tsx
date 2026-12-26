import React, { createContext, use, useMemo, useRef } from 'react';
import type { useFalteiStore } from './hooks/useFalteiStore';
import { FaltaTipo, MateriaStats, UserFalta } from './types/domain';
import type { RecordFaltaParams } from './utils/faltaRecord';
import type { TabKey } from './visual/Menu';
import { primeiraVez } from './utils/cenas';
import { avisar } from './visual/Aviso';

type Store = ReturnType<typeof useFalteiStore>;

export interface Navegacao {
  ir: (aba: TabKey) => void;
  /** `origem` é o cartão tocado: ele se transforma na página da matéria. */
  abrirMateria: (id: string, origem?: HTMLElement | null) => void;
  abrirDia: (iso: string) => void;
  novaProva: (iso?: string) => void;
  simular: (dias: string[]) => void;
  editarGrade: () => void;
  planejarProxima: () => void;
  abrirAjustes: () => void;
}

export interface Contexto extends Navegacao {
  store: Store;
  stats: MateriaStats[];
  statsDe: (id: string) => MateriaStats | undefined;
  /** Grava e oferece "Desfazer". */
  registrar: (p: RecordFaltaParams, aviso: string) => void;
  apagar: (faltas: UserFalta[], aviso: string) => void;
  mudarTipo: (falta: UserFalta, tipo: FaltaTipo, aviso: string) => void;
  marcarVarias: (entradas: Parameters<Store['bulkProgramFaltas']>[0]) => Promise<void>;
}

const Ctx = createContext<Contexto | null>(null);
export const useApp = () => use(Ctx)!;

const FALHA = 'Não deu para salvar. Tente de novo.';
const igual = (a: UserFalta, b: UserFalta) =>
  a.tipo === b.tipo && a.horas === b.horas && a.horasAbatidas === b.horasAbatidas && a.tipoFalta === b.tipoFalta;

export const ProvedorApp: React.FC<{
  store: Store;
  stats: MateriaStats[];
  navegacao: Navegacao;
  children: React.ReactNode;
}> = ({ store, stats, navegacao, children }) => {
  const vivo = useRef(store);
  vivo.current = store;

  const acoes = useMemo(() => {
    const doDia = (materiaId: string, data: string) =>
      vivo.current.faltas.filter((f) => f.materiaId === materiaId && f.data === data);
    /** Devolve um dia exatamente ao que era antes. */
    const restaurar = async (materiaId: string, data: string, antes: UserFalta[]) => {
      const agora = doDia(materiaId, data);
      for (const f of agora) if (!antes.some((a) => a.id === f.id)) await vivo.current.deleteFalta(f.id);
      for (const a of antes) {
        const atual = agora.find((f) => f.id === a.id);
        if (!atual || !igual(atual, a)) await vivo.current.recordFalta(a);
      }
    };
    const fazer = (materiaId: string, data: string, aviso: string, gravar: () => Promise<unknown>, dica?: string) => {
      const antes = doDia(materiaId, data);
      avisar(aviso, () => void restaurar(materiaId, data, antes).catch(() => avisar(FALHA)), undefined, dica);
      gravar().catch(() => avisar(FALHA));
    };
    return {
      registrar: (p: RecordFaltaParams, aviso: string) => {
        const estreia = vivo.current.tudo.faltas.length === 0 && primeiraVez('primeira_falta');
        fazer(p.materiaId, p.data, aviso, () => vivo.current.recordFalta(p), estreia ? 'Errou? É só desfazer' : undefined);
      },
      apagar: (lista: UserFalta[], aviso: string) =>
        fazer(lista[0].materiaId, lista[0].data, aviso, async () => {
          for (const f of lista) await vivo.current.deleteFalta(f.id);
        }),
      mudarTipo: (f: UserFalta, tipo: FaltaTipo, aviso: string) =>
        fazer(f.materiaId, f.data, aviso, () => vivo.current.updateFaltaTipo(f.id, tipo)),
      marcarVarias: async (entradas: Parameters<Store['bulkProgramFaltas']>[0]) => {
        try {
          const n = await vivo.current.bulkProgramFaltas(entradas);
          if (n === 0) return;
          avisar(n === 1 ? 'Falta marcada' : `${n} faltas marcadas`, () => {
            void (async () => {
              for (const e of entradas)
                for (const f of doDia(e.materiaId, e.data)) await vivo.current.deleteFalta(f.id);
            })().catch(() => avisar(FALHA));
          });
        } catch {
          avisar(FALHA);
        }
      },
    };
  }, []);

  const valor: Contexto = {
    store,
    stats,
    statsDe: (id) => stats.find((s) => s.materia.id === id),
    ...acoes,
    ...navegacao,
  };
  return <Ctx value={valor}>{children}</Ctx>;
};
