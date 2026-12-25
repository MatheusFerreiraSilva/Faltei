import React, { useState } from 'react';
import { useApp } from '../../contexto';
import { PeriodoId } from '../../types/domain';
import { batidas } from '../../utils/planejar';
import { pedirCena } from '../../utils/cenas';
import { avisar } from '../../visual/Aviso';
import { parado } from '../../visual/movimento';
import { EscolherMaterias, jaNaGrade } from './EscolherMaterias';
import { Sinais } from './Sinais';

/** Montar a grade do semestre com matérias de um ou de vários períodos. */
export const ImportarPeriodo: React.FC<{ onPronto?: () => void }> = ({ onPronto }) => {
  const { store } = useApp();
  const { catalogo, materias, userProfile } = store;
  const doPeriodo = (p: PeriodoId | null | undefined) =>
    p && p !== 'optativa' ? catalogo.filter((c) => c.periodo === p).map((c) => c.id) : [];
  const meu = userProfile?.periodoAtual ?? null;
  // O primeiro período vem todo marcado, que é o caso mais comum; os outros a pessoa soma.
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(() => new Set(doPeriodo(meu)));
  const [comecou, setComecou] = useState(Boolean(meu));
  const [salvando, setSalvando] = useState(false);
  const novas = catalogo.filter((c) => marcadas.has(c.id) && !jaNaGrade(materias, c));
  const periodos = new Set(novas.map((c) => c.periodo)).size;
  const juntas = [...materias, ...novas];

  const adicionar = async () => {
    setSalvando(true);
    const primeira = materias.length === 0;
    try {
      const n = await store.importarMaterias(novas.map((c) => c.id));
      const cena =
        primeira &&
        n > 0 &&
        pedirCena({ tipo: 'grade', nomes: novas.map((c) => c.nome) }, `grade:${store.semestreConfig.id}`, !parado());
      // A cena já diz quantas entraram.
      if (!cena) avisar(n === 1 ? '1 matéria na sua grade' : `${n} matérias na sua grade`);
      setMarcadas(new Set());
      onPronto?.();
    } catch {
      avisar('Não deu para adicionar. Tente de novo.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div data-testid="importar-periodo">
      <EscolherMaterias
        catalogo={catalogo}
        inicial={meu}
        marcadas={marcadas}
        onPeriodo={(p) => {
          if (!comecou) setMarcadas(new Set(doPeriodo(p)));
          setComecou(true);
        }}
        onMarcar={(ids, liga) =>
          setMarcadas((antes) => {
            const s = new Set(antes);
            for (const id of ids) {
              if (liga) s.add(id);
              else s.delete(id);
            }
            return s;
          })
        }
        trava={(c) => (jaNaGrade(materias, c) ? 'Já está na grade' : null)}
        extra={(c) => <Sinais curto sinais={batidas(c, juntas)} />}
      />
      {comecou && (
        <div className="grudado">
          <button
            type="button"
            className="cheio inteiro"
            disabled={salvando || novas.length === 0}
            onClick={() => void adicionar()}
          >
            {novas.length === 0
              ? 'Marque o que você cursa'
              : `Adicionar ${novas.length} ${novas.length === 1 ? 'matéria' : 'matérias'}${periodos > 1 ? ` de ${periodos} períodos` : ''}`}
          </button>
        </div>
      )}
    </div>
  );
};
