import React, { useState } from 'react';
import { useApp } from '../../contexto';
import { UserEvento } from '../../types/domain';
import { addDaysIso } from '../../utils/attendance';
import { aulasDoDia, detalheDoEvento, tituloDoEvento } from '../../utils/aulas';
import { dataLonga, maiuscula } from '../../utils/datas';
import { diaSemAula } from '../../utils/semestre';
import { avisar } from '../../visual/Aviso';
import { Gaveta } from '../../visual/Janela';
import { ListaAulas } from '../aula/ListaAulas';

/** Um dia qualquer: provas, aulas com os mesmos botões do Hoje e atalhos. */
export const DiaGaveta: React.FC<{ data: string; onFechar: () => void }> = ({ data, onFechar }) => {
  const { store, novaProva, simular } = useApp();
  const { todayStr: hoje, semestreConfig: semestre, materias, eventos } = store;
  const aulas = aulasDoDia(materias, semestre, data);
  const [aberta, setAberta] = useState<string | null>(aulas[0]?.materia.id ?? null);
  const livre = diaSemAula(data, semestre);
  const doDia = eventos.filter((e) => e.data === data);
  const vespera = addDaysIso(data, -1);
  const temVespera = vespera > hoje && aulasDoDia(materias, semestre, vespera).length > 0;

  const apagarEvento = async (e: UserEvento) => {
    const { id: _id, userId: _u, semestreId: _s, materiaId, disciplinaKey: _k, createdAt: _c, updatedAt: _a, ...resto } = e;
    try {
      await store.deleteEvento(e.id);
      avisar('Data apagada', () =>
        void store.addEvento({ ...resto, materia: materias.find((m) => m.id === materiaId) })
      );
    } catch {
      avisar('Não deu para apagar. Tente de novo.');
    }
  };

  return (
    <Gaveta titulo={maiuscula(dataLonga(data))} onFechar={onFechar}>
      {livre && livre.motivo !== 'domingo' && (
        <p className="linha">
          <span>
            {livre.motivo === 'feriado' ? livre.titulo.replace('Feriado: ', '') : livre.titulo}
            <span className="apoio">
              {livre.motivo === 'feriado' ? 'Feriado. Não tem aula e o saldo não muda.' : livre.texto}
            </span>
          </span>
        </p>
      )}
      {doDia.map((e) => (
        <div key={e.id} className="linhaCom">
          <span>
            {tituloDoEvento(e)}
            {detalheDoEvento(e) && <span className="apoio">{detalheDoEvento(e)}</span>}
          </span>
          <button
            type="button"
            className="texto"
            aria-label={`Apagar ${tituloDoEvento(e)}`}
            onClick={() => void apagarEvento(e)}
          >
            Apagar
          </button>
        </div>
      ))}
      <ListaAulas aulas={aulas} data={data} aberta={aberta} onAbrir={setAberta} />
      {aulas.length === 0 && doDia.length === 0 && !(livre && livre.motivo !== 'domingo') && (
        <p style={{ padding: '16px 0' }}>Nenhuma aula neste dia.</p>
      )}
      <div className="pares" style={{ marginTop: 18 }}>
        {doDia.length > 0 && temVespera ? (
          <button type="button" className="contorno" onClick={() => simular([vespera])}>
            Posso faltar na véspera?
          </button>
        ) : (
          aulas.length > 0 &&
          data > hoje && (
            <button type="button" className="contorno" onClick={() => simular([data])}>
              Posso faltar?
            </button>
          )
        )}
        <button type="button" className="contorno" onClick={() => novaProva(data)}>
          Adicionar prova
        </button>
      </div>
    </Gaveta>
  );
};
