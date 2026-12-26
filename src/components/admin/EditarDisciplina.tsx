import React, { useState } from 'react';
import { useApp } from '../../contexto';
import { CatalogoDisciplina, PeriodoId } from '../../types/domain';
import { erroDaDisciplina } from '../../utils/administracao';
import { slugifyDisciplinaNome } from '../../utils/disciplinaKey';
import { avisar } from '../../visual/Aviso';
import { Gaveta } from '../../visual/Janela';
import { CamposHorario } from '../grade/CamposHorario';
import { nomeDoPeriodo, PERIODOS } from '../grade/EscolherMaterias';

const FALHA = 'O servidor não aceitou. Confira a internet e se as regras do Firebase estão publicadas.';

export const EditarDisciplina: React.FC<{ disciplina: CatalogoDisciplina | null; onFechar: () => void }> = ({
  disciplina,
  onFechar,
}) => {
  const { store } = useApp();
  const [nome, setNome] = useState(disciplina?.nome ?? '');
  const [local, setLocal] = useState(disciplina?.local ?? '');
  const [periodo, setPeriodo] = useState<PeriodoId>(disciplina?.periodo ?? '1');
  const [carga, setCarga] = useState(disciplina?.cargaHorariaTotal ?? 30);
  const [horarios, setHorarios] = useState(
    disciplina?.horarios ?? [{ diaSemana: 1 as const, horarioInicio: '08:00', horarioFim: '10:00', horas: 2 }]
  );
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [tirando, setTirando] = useState(false);

  const enviar = async (acao: () => Promise<unknown>, pronto: string) => {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
      avisar(pronto);
      onFechar();
    } catch {
      setErro(FALHA);
      setOcupado(false);
    }
  };
  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    const semestreId = store.semestreConfig.id;
    const d: CatalogoDisciplina = {
      id: disciplina?.id ?? `unirio_${semestreId.replace('.', '_')}_p${periodo}_${slugifyDisciplinaNome(nome).replace(/-/g, '_')}`.slice(0, 128),
      semestreId,
      nome,
      local,
      periodo,
      horarios,
      divisaoDiferente: false,
      cargaHorariaTotal: carga,
    };
    const problema = erroDaDisciplina(d, store.catalogo);
    if (problema) return setErro(problema);
    void enviar(() => store.salvarDisciplina(d), 'Catálogo atualizado');
  };

  return (
    <Gaveta titulo={disciplina ? 'Editar matéria' : 'Nova matéria no catálogo'} onFechar={onFechar}>
      <form onSubmit={salvar}>
        <label className="campo">
          Nome
          <input required minLength={2} maxLength={160} value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
        <div className="duas">
          <label className="campo">
            Período
            <select value={periodo} onChange={(e) => setPeriodo(e.target.value as PeriodoId)}>
              {PERIODOS.map((p) => (
                <option key={p} value={p}>
                  {nomeDoPeriodo(p)}
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            Carga (h)
            <input
              type="number"
              required
              min={1}
              max={1000}
              value={Number.isNaN(carga) ? '' : carga}
              onChange={(e) => setCarga(e.target.value === '' ? NaN : Number(e.target.value))}
            />
          </label>
        </div>
        <label className="campo">
          Sala
          <input maxLength={160} value={local} onChange={(e) => setLocal(e.target.value)} />
        </label>
        <CamposHorario horarios={horarios} setHorarios={setHorarios} />
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
        <button type="submit" className="cheio inteiro" style={{ marginTop: 18 }} disabled={ocupado}>
          Salvar no catálogo
        </button>
        {disciplina && !tirando && (
          <button type="button" className="texto perigo" onClick={() => setTirando(true)}>
            Tirar do catálogo
          </button>
        )}
        {disciplina && tirando && (
          <div className="confere" style={{ marginTop: 14 }}>
            <p>{disciplina.nome} deixa de aparecer para quem monta a grade. Quem já tem continua com ela.</p>
            <button
              type="button"
              className="contorno"
              disabled={ocupado}
              onClick={() => void enviar(() => store.tirarDisciplina(disciplina.id), 'Matéria tirada do catálogo')}
            >
              Tirar mesmo assim
            </button>
          </div>
        )}
      </form>
    </Gaveta>
  );
};
