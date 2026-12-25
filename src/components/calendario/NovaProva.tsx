import React, { useState } from 'react';
import { useApp } from '../../contexto';
import { UserEventoTipo } from '../../types/domain';
import { aulasDoDia, registrosDe, TIPOS_EVENTO } from '../../utils/aulas';
import { avisar } from '../../visual/Aviso';
import { Gaveta } from '../../visual/Janela';

const TIPOS = (Object.keys(TIPOS_EVENTO) as UserEventoTipo[]).filter((t) => t !== 'sem_aula');

export const NovaProva: React.FC<{ data: string; onFechar: () => void }> = ({ data: inicial, onFechar }) => {
  const { store } = useApp();
  const { materias, faltas, semestreConfig: semestre } = store;
  const [tipo, setTipo] = useState<UserEventoTipo>('prova');
  const [materiaId, setMateriaId] = useState(
    () => aulasDoDia(materias, semestre, inicial)[0]?.materia.id ?? materias[0]?.id ?? ''
  );
  const [outra, setOutra] = useState('');
  const [data, setData] = useState(inicial);
  const [mais, setMais] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [horario, setHorario] = useState('');
  const [grupo, setGrupo] = useState('');
  const [detalhes, setDetalhes] = useState('');
  const [salvando, setSalvando] = useState(false);
  const materia = materias.find((m) => m.id === materiaId);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    try {
      await store.addEvento({
        materia,
        disciplinaNome: outra.trim() || undefined,
        data,
        tipo,
        titulo: titulo.trim().length >= 2 ? titulo : TIPOS_EVENTO[tipo],
        horario,
        grupo,
        detalhes,
      });
      const marcou = materia && registrosDe(faltas, materia.id, data).some((f) => f.tipo === 'programada');
      avisar(
        marcou
          ? 'Adicionada. Você marcou falta neste dia'
          : `${TIPOS_EVENTO[tipo]}: ${data.slice(8)}/${data.slice(5, 7)} no calendário`
      );
      onFechar();
    } catch {
      avisar('Não deu para salvar. Tente de novo.');
      setSalvando(false);
    }
  };

  return (
    <Gaveta titulo="Nova prova ou entrega" onFechar={onFechar}>
      <form onSubmit={salvar}>
        <label className="campo">
          Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value as UserEventoTipo)}>
            {TIPOS.map((t) => (
              <option key={t} value={t}>
                {TIPOS_EVENTO[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          Matéria
          <select value={materiaId} onChange={(e) => setMateriaId(e.target.value)}>
            {materias.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
            <option value="">Outra</option>
          </select>
        </label>
        {!materia && (
          <label className="campo">
            Nome
            <input required minLength={2} maxLength={160} value={outra} onChange={(e) => setOutra(e.target.value)} />
          </label>
        )}
        <label className="campo">
          Data
          <input type="date" required value={data} onChange={(e) => setData(e.target.value)} />
        </label>
        {mais ? (
          <>
            <label className="campo">
              Assunto
              <input maxLength={160} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
            </label>
            <div className="duas">
              <label className="campo">
                Horário
                <input type="time" value={horario} onChange={(e) => setHorario(e.target.value)} />
              </label>
              <label className="campo">
                Grupo
                <input maxLength={100} value={grupo} onChange={(e) => setGrupo(e.target.value)} />
              </label>
            </div>
            <label className="campo">
              Detalhes
              <textarea rows={2} maxLength={240} value={detalhes} onChange={(e) => setDetalhes(e.target.value)} />
            </label>
          </>
        ) : (
          <button type="button" className="texto" style={{ padding: 0, marginTop: 10 }} onClick={() => setMais(true)}>
            Pôr assunto, horário ou grupo
          </button>
        )}
        <button type="submit" className="cheio inteiro" style={{ marginTop: 18 }} disabled={salvando || !data}>
          Adicionar
        </button>
      </form>
    </Gaveta>
  );
};
