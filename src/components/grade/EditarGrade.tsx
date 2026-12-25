import React, { useMemo, useState } from 'react';
import { useApp } from '../../contexto';
import { CatalogoDisciplina, DiaSemana } from '../../types/domain';
import { searchCatalogoDisciplinas } from '../../utils/catalogImport';
import { DIAS, maiuscula } from '../../utils/datas';
import { descreverRegra } from '../../utils/regra';
import { avisar } from '../../visual/Aviso';
import { Icone } from '../../visual/Icone';
import { Janela } from '../../visual/Janela';
import { horariosCurtos, jaNaGrade } from './EscolherMaterias';
import { ImportarPeriodo } from './ImportarPeriodo';
import { NovaMateria } from './NovaMateria';

/** Montar a grade: período inteiro, busca no catálogo ou matéria própria. */
const EditarGrade: React.FC<{ onFechar: () => void }> = ({ onFechar }) => {
  const { store, abrirMateria } = useApp();
  const { catalogo, materias, userProfile } = store;
  const [busca, setBusca] = useState('');
  const [dia, setDia] = useState<DiaSemana | 'all'>('all');
  const [nova, setNova] = useState(false);
  const [adicionando, setAdicionando] = useState<string | null>(null);
  const procurando = busca.trim().length > 1 || dia !== 'all';
  const achadas = useMemo(
    () => (procurando ? searchCatalogoDisciplinas(catalogo, { query: busca, diaSemana: dia, periodo: 'all' }) : []),
    [busca, catalogo, dia, procurando]
  );

  const adicionar = async (c: CatalogoDisciplina) => {
    setAdicionando(c.id);
    try {
      await store.addMateria({
        catalogoId: c.id,
        disciplinaKey: c.id,
        nome: c.nome,
        local: '',
        periodo: c.periodo,
        horarios: c.horarios,
        blocosAula: c.blocosAula,
        regraModo: c.divisaoDiferente ? 'diferente_por_dia' : 'horas_totais',
        cargaHorariaTotal: c.cargaHorariaTotal,
        percentualLimite: userProfile?.percentualPadrao ?? 25,
        cotaIsoladaPorDia: false,
      });
      avisar('Matéria na sua grade');
    } catch {
      avisar('Não deu para adicionar. Tente de novo.');
    } finally {
      setAdicionando(null);
    }
  };

  return (
    <Janela classe="cheia" rotulo="Editar grade" onFechar={onFechar}>
      <div className="pag">
        <header>
          <h1 tabIndex={-1} data-foco style={{ outline: 'none' }}>
            Sua grade
          </h1>
          <button type="button" className="redondo" aria-label="Fechar" onClick={onFechar}>
            <Icone nome="fecha" />
          </button>
        </header>

        {materias.length > 0 && (
          <div className="painel">
            {materias.map((m) => (
              <button key={m.id} type="button" className="linha" onClick={() => abrirMateria(m.id)}>
                <span>
                  {m.nome}
                  <span className="apoio">{horariosCurtos(m)}</span>
                  <span className="apoio">{descreverRegra(m)}</span>
                </span>
                <Icone nome="vai" />
              </button>
            ))}
          </div>
        )}

        <h2>Adicionar matérias</h2>
        <div className="painel solto" style={{ marginTop: 8 }}>
          <ImportarPeriodo />
        </div>

        <h2>Procurar no catálogo</h2>
        <div className="painel solto" style={{ marginTop: 8 }}>
          <label className="campo" style={{ marginTop: 0 }}>
            <span className="so">Nome da matéria</span>
            <input
              type="search"
              value={busca}
              placeholder="Genética, Radiologia…"
              onChange={(e) => setBusca(e.target.value)}
            />
          </label>
          <div className="chips" style={{ marginTop: 12 }} role="group" aria-label="Dia da semana">
            {([1, 2, 3, 4, 5, 6] as DiaSemana[]).map((d) => (
              <button key={d} type="button" aria-pressed={dia === d} onClick={() => setDia(dia === d ? 'all' : d)}>
                {maiuscula(DIAS[d].slice(0, 3))}
              </button>
            ))}
          </div>
          {achadas.slice(0, 30).map((c) => {
            const tem = jaNaGrade(materias, c);
            return (
              <div key={c.id} className="linhaCom">
                <span>
                  {c.nome}
                  <span className="apoio">
                    {c.periodo === 'optativa' ? 'Optativa' : `${c.periodo}º período`} · {horariosCurtos(c)}
                  </span>
                </span>
                <button
                  type="button"
                  className="contorno"
                  disabled={tem || adicionando === c.id}
                  aria-label={tem ? `${c.nome} já está na grade` : `Adicionar ${c.nome}`}
                  onClick={() => void adicionar(c)}
                >
                  {tem ? 'Na grade' : 'Adicionar'}
                </button>
              </div>
            );
          })}
          {procurando && achadas.length === 0 && (
            <p style={{ paddingTop: 16 }}>Nada com esse nome. Você pode criar a matéria logo abaixo.</p>
          )}
        </div>

        <button type="button" className="contorno inteiro" onClick={() => setNova(true)}>
          Criar matéria fora do catálogo
        </button>
      </div>
      {nova && <NovaMateria onFechar={() => setNova(false)} />}
    </Janela>
  );
};
export default EditarGrade;
