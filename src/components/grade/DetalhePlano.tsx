import React from 'react';
import { CatalogoDisciplina } from '../../types/domain';
import { chaveDe, destrava, preRequisitos, Sinal } from '../../utils/planejar';
import { Gaveta } from '../../visual/Janela';
import { horariosCurtos, nomeDoPeriodo } from './EscolherMaterias';
import { Sinais } from './Sinais';

interface DetalhePlanoProps {
  c: CatalogoDisciplina;
  sinais: Sinal[];
  catalogo: CatalogoDisciplina[];
  /** O que cabe no lugar desta, sem bater com o resto. */
  trocas: CatalogoDisciplina[];
  onTrocar: (por: CatalogoDisciplina) => void;
  onTirar: () => void;
  onFechar: () => void;
}

export const DetalhePlano: React.FC<DetalhePlanoProps> = ({ c, sinais, catalogo, trocas, onTrocar, onTirar, onFechar }) => {
  const abre = destrava(chaveDe(c));
  const abertas = catalogo.filter((x) => abre.has(chaveDe(x)));
  const pede = preRequisitos(chaveDe(c));
  return (
    <Gaveta titulo={c.nome} onFechar={onFechar}>
      <p className="apoio">
        {nomeDoPeriodo(c.periodo)} · {horariosCurtos(c)}
      </p>
      <div className="sinaisG">
        <Sinais sinais={sinais} />
      </div>
      {pede.length > 0 && (
        <p className="nota">
          <b>Pré-requisitos:</b> {pede.join(', ')}.
        </p>
      )}
      {abertas.length > 0 && (
        <p className="nota">
          <b>
            Libera {abertas.length} {abertas.length === 1 ? 'matéria' : 'matérias'}:
          </b>{' '}
          {abertas
            .slice(0, 4)
            .map((x) => x.nome)
            .join(', ')}
          {abertas.length > 4 ? ` e mais ${abertas.length - 4}` : ''}.
        </p>
      )}
      {trocas.length > 0 && (
        <div className="bloco">
          <h3 className="rotulo">Cabe no lugar dela</h3>
          {trocas.map((t) => (
            <div key={t.id} className="linhaCom">
              <span>
                {t.nome}
                <span className="apoio">{horariosCurtos(t)}</span>
              </span>
              <button type="button" className="contorno" aria-label={`Trocar por ${t.nome}`} onClick={() => onTrocar(t)}>
                Trocar
              </button>
            </div>
          ))}
        </div>
      )}
      <button type="button" className="contorno inteiro" style={{ marginTop: 18 }} onClick={onTirar}>
        Tirar da grade
      </button>
    </Gaveta>
  );
};
