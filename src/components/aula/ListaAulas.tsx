import React from 'react';
import { useApp } from '../../contexto';
import { useAgora } from '../../hooks/useAgora';
import { AulaDoDia, registrosDe } from '../../utils/aulas';
import { hora } from '../../utils/datas';
import { situacao } from '../../utils/situacao';
import { RegistroAula, rotuloDoRegistro } from './RegistroAula';

/** Aulas de um dia; a aberta mostra os botões de falta. */
export const ListaAulas: React.FC<{
  aulas: AulaDoDia[];
  data: string;
  aberta: string | null | undefined;
  onAbrir: (id: string | null) => void;
  ref?: React.Ref<HTMLUListElement>;
}> = ({ aulas, data, aberta, onAbrir, ref }) => {
  const { store, statsDe } = useApp();
  const agora = useAgora();
  const quando = (a: AulaDoDia) =>
    data !== store.todayStr || agora < a.inicio
      ? a.blocos.map((b) => `${hora(b.inicio)} às ${hora(b.fim)}`).join(' e ')
      : agora >= a.fim
        ? 'Já terminou'
        : `Agora, até ${hora(a.fim)}`;
  return (
    <ul ref={ref}>
      {aulas.map((a) => {
        const { id, nome } = a.materia;
        const s = statsDe(id);
        if (!s) return null;
        const ab = aberta === id;
        const c = situacao(s);
        const regs = registrosDe(store.faltas, id, data);
        return (
          <li key={id} className={`aula ${ab ? 'aberta' : ''}`}>
            <button type="button" aria-expanded={ab} onClick={() => onAbrir(ab ? null : id)}>
              <strong>{nome}</strong>
              <span className={`resta num ${c.estado}`}>{ab ? '' : c.texto}</span>
              <span className="apoio">
                {[quando(a), a.local, ...(ab ? [] : regs.map(rotuloDoRegistro))].filter(Boolean).join(' · ')}
              </span>
            </button>
            {ab && <RegistroAula key={data} aula={a} data={data} />}
          </li>
        );
      })}
    </ul>
  );
};
