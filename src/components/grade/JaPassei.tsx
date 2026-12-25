import React from 'react';
import { CatalogoDisciplina } from '../../types/domain';
import { chaveDe } from '../../utils/planejar';
import { Gaveta } from '../../visual/Janela';
import { EscolherMaterias } from './EscolherMaterias';

interface JaPasseiProps {
  catalogo: CatalogoDisciplina[];
  feitas: ReadonlySet<string>;
  /** Tudo o que a pessoa cursa no semestre, já marcado ou não. */
  doSemestre: ReadonlySet<string>;
  acabou: boolean;
  onMudar: (feitas: string[]) => void;
  onFechar: () => void;
}

/** "O que você já passou?": um toque para o caso comum, matéria por matéria para quem é irregular. */
export const JaPassei: React.FC<JaPasseiProps> = ({ catalogo, feitas, doSemestre, acabou, onMudar, onFechar }) => {
  const ate = (n: number) =>
    catalogo.filter((c) => Number(c.periodo) <= n && !doSemestre.has(chaveDe(c))).map(chaveDe);
  // O atalho não mexe em optativas nem no que é deste semestre: a pessoa marcou por conta própria.
  const fixas = catalogo
    .filter((c) => feitas.has(chaveDe(c)) && (c.periodo === 'optativa' || doSemestre.has(chaveDe(c))))
    .map(chaveDe);
  // Período em que a pessoa ainda cursa tudo não acrescenta nada: não vira botão.
  const opcoes = [1, 2, 3, 4, 5, 6, 7, 8].filter((n) => ate(n).length > ate(n - 1).length);
  const igual = (n: number) => {
    const lista = ate(n);
    return lista.length === feitas.size - fixas.length && lista.every((k) => feitas.has(k));
  };
  return (
    <Gaveta titulo="O que você já passou?" onFechar={onFechar}>
      <p className="apoio" style={{ margin: '4px 0 14px' }}>
        Só você vê. Não precisa de nota: serve para avisar o que falta de pré-requisito.
      </p>
      <h3 className="rotulo">Tudo até o período</h3>
      <div className="chips ate" role="group" aria-label="Passei em tudo até o período">
        {opcoes.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={igual(n)}
            onClick={() => onMudar(igual(n) ? fixas : [...ate(n), ...fixas])}
          >
            {n}º
          </button>
        ))}
      </div>
      <h3 className="rotulo">Ou matéria por matéria</h3>
      <EscolherMaterias
        busca
        catalogo={catalogo}
        inicial={null}
        marcadas={new Set(catalogo.filter((c) => feitas.has(chaveDe(c))).map((c) => c.id))}
        onMarcar={(ids, liga) => {
          const chaves = catalogo.filter((c) => ids.includes(c.id)).map(chaveDe);
          onMudar(liga ? [...new Set([...feitas, ...chaves])] : [...feitas].filter((k) => !chaves.includes(k)));
        }}
        extra={(c) => doSemestre.has(chaveDe(c)) && <span className="apoio">{acabou ? 'Era deste semestre' : 'Você está cursando'}</span>}
      />
      <div className="grudado">
        <button type="button" className="cheio inteiro" onClick={onFechar}>
          Pronto
        </button>
      </div>
    </Gaveta>
  );
};
