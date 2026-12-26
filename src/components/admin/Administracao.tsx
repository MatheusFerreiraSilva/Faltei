import React, { useMemo, useRef, useState } from 'react';
import { useApp } from '../../contexto';
import { CatalogoDisciplina, SemestreConfig } from '../../types/domain';
import { avisoVale, checar, erroDoSemestre, MAX_AVISO, proximoId, rascunhoDoProximo } from '../../utils/administracao';
import { diffCatalogs, normalizeBlocosFromHorarios } from '../../utils/attendance';
import { parseStructuredCatalogInput, searchCatalogoDisciplinas } from '../../utils/catalogImport';
import { chaveDe } from '../../utils/planejar';
import { momentoDoSemestre } from '../../utils/semestre';
import { avisar } from '../../visual/Aviso';
import { Icone } from '../../visual/Icone';
import { Gaveta, Janela } from '../../visual/Janela';
import { horariosCurtos, nomeDoPeriodo } from '../grade/EscolherMaterias';
import { baixar } from './baixar';
import { ErrosAvisados } from './ErrosAvisados';
import { EditarDisciplina } from './EditarDisciplina';

const data = (iso: string) => iso.split('-').reverse().join('/');
const FALHA = 'O servidor não aceitou. Confira a internet e se as regras do Firebase estão publicadas.';

/** Uma gravação por vez, sempre com resposta na tela. */
function useEnvio() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const enviar = async (acao: () => Promise<unknown>, pronto: string) => {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
      avisar(pronto);
      return true;
    } catch {
      setErro(FALHA);
      return false;
    } finally {
      setOcupado(false);
    }
  };
  return { ocupado, erro, setErro, enviar };
}
const Erro: React.FC<{ texto: string | null }> = ({ texto }) =>
  texto ? (
    <p className="erro" role="alert">
      {texto}
    </p>
  ) : null;

const Recado: React.FC = () => {
  const { avisoGeral, publicarAviso, tirarAviso, todayStr } = useApp().store;
  const atual = avisoVale(avisoGeral, todayStr) ? avisoGeral : null;
  const [texto, setTexto] = useState(atual?.texto ?? '');
  const [ate, setAte] = useState(atual?.ate ?? '');
  const { ocupado, erro, enviar } = useEnvio();
  return (
    <form
      className="painel solto"
      onSubmit={(e) => {
        e.preventDefault();
        void enviar(() => publicarAviso(texto, ate), 'Recado publicado');
      }}
    >
      <p>{atual ? `No ar até ${data(atual.ate)}.` : 'Aparece no alto do Hoje de quem entra com conta.'}</p>
      <label className="campo" style={{ marginTop: 0 }}>
        Recado
        <textarea
          required
          minLength={3}
          maxLength={MAX_AVISO}
          rows={3}
          value={texto}
          placeholder="A inscrição de 2027.1 abre dia 11/01 no Portal."
          onChange={(e) => setTexto(e.target.value)}
        />
        <small>
          {texto.length} de {MAX_AVISO}
        </small>
      </label>
      <label className="campo" style={{ marginTop: 0 }}>
        Mostrar até
        <input type="date" required min={todayStr} value={ate} onChange={(e) => setAte(e.target.value)} />
      </label>
      <Erro texto={erro} />
      <div className="pares">
        <button type="submit" className="cheio" disabled={ocupado}>
          {atual ? 'Trocar recado' : 'Publicar recado'}
        </button>
        {atual && (
          <button
            type="button"
            className="contorno"
            disabled={ocupado}
            onClick={() => void enviar(tirarAviso, 'Recado retirado').then((ok) => ok && (setTexto(''), setAte('')))}
          >
            Tirar do ar
          </button>
        )}
      </div>
    </form>
  );
};

/** Datas e dias sem aula, para o semestre em curso e para o próximo. */
const CamposSemestre: React.FC<{ s: SemestreConfig; onMudar: (s: SemestreConfig) => void }> = ({ s, onMudar }) => {
  const [dia, setDia] = useState('');
  const [nome, setNome] = useState('');
  return (
    <>
      <div className="duas">
        <label className="campo" style={{ marginTop: 0 }}>
          Primeira aula
          <input type="date" value={s.dataInicio} onChange={(e) => onMudar({ ...s, dataInicio: e.target.value })} />
        </label>
        <label className="campo" style={{ marginTop: 0 }}>
          Última aula
          <input type="date" value={s.dataFim} onChange={(e) => onMudar({ ...s, dataFim: e.target.value })} />
        </label>
      </div>
      <h3>Dias sem aula</h3>
      <div>
        {s.feriados.map((f) => (
          <div key={f.data} className="linhaCom">
            <span>
              {f.nome}
              <span className="apoio">{data(f.data)}</span>
            </span>
            <button
              type="button"
              className="texto"
              aria-label={`Tirar ${f.nome}`}
              onClick={() => onMudar({ ...s, feriados: s.feriados.filter((x) => x.data !== f.data) })}
            >
              Tirar
            </button>
          </div>
        ))}
      </div>
      <div className="duas">
        <label className="campo" style={{ marginTop: 0 }}>
          Outro dia
          <input type="date" min={s.dataInicio} max={s.dataFim} value={dia} onChange={(e) => setDia(e.target.value)} />
        </label>
        <label className="campo" style={{ marginTop: 0 }}>
          Motivo
          <input maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} />
        </label>
      </div>
      <button
        type="button"
        className="contorno"
        disabled={!dia || !nome.trim()}
        onClick={() => {
          onMudar({
            ...s,
            feriados: [...s.feriados.filter((f) => f.data !== dia), { data: dia, nome: nome.trim() }].sort((a, b) =>
              a.data.localeCompare(b.data)
            ),
          });
          setDia('');
          setNome('');
        }}
      >
        Adicionar dia sem aula
      </button>
    </>
  );
};

const SemestreAtual: React.FC = () => {
  const { semestreConfig, updateSemestreConfig } = useApp().store;
  const [s, setS] = useState(semestreConfig);
  const { ocupado, erro, setErro, enviar } = useEnvio();
  return (
    <form
      className="painel solto"
      onSubmit={(e) => {
        e.preventDefault();
        const problema = erroDoSemestre(s);
        if (problema) return setErro(problema);
        void enviar(() => updateSemestreConfig(s), 'Semestre atualizado para todos');
      }}
    >
      <CamposSemestre s={s} onMudar={setS} />
      <Erro texto={erro} />
      <button type="submit" className="cheio inteiro" disabled={ocupado || s === semestreConfig}>
        Salvar para todos
      </button>
    </form>
  );
};

/** Abre o semestre seguinte: datas, matérias e uma confirmação que diz o que acontece com a turma. */
const ProximoSemestre: React.FC<{ onPronto: () => void }> = ({ onPronto }) => {
  const { semestreConfig, catalogo, publishCatalogUpdate, todayStr } = useApp().store;
  const [s, setS] = useState(() => rascunhoDoProximo(semestreConfig));
  const [oficial, setOficial] = useState<CatalogoDisciplina[] | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const arquivo = useRef<HTMLInputElement>(null);
  const { ocupado, erro, setErro, enviar } = useEnvio();
  const materias = useMemo(
    () => (oficial ?? catalogo).map((d) => ({ ...d, semestreId: s.id })),
    [catalogo, oficial, s.id]
  );
  const mudancas = useMemo(() => {
    // O id muda a cada semestre; o nome é o que liga uma matéria à outra.
    const porNome = (l: CatalogoDisciplina[]) => l.map((c) => ({ ...c, id: chaveDe(c) }));
    const d = oficial ? diffCatalogs(porNome(catalogo), porNome(oficial)).map((x) => x.status) : [];
    const n = (t: string) => d.filter((x) => x === t).length;
    return `${n('added')} novas, ${n('updated')} com mudança e ${n('removed')} que saem`;
  }, [catalogo, oficial]);
  const emAula = momentoDoSemestre(semestreConfig, todayStr) !== 'encerrado';

  const ler = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setErro(null);
    try {
      const lido = parseStructuredCatalogInput(await f.text(), s);
      setOficial(
        lido.disciplinas.map((d) => ({ ...d, blocosAula: normalizeBlocosFromHorarios(d.horarios, d.local, d.id) }))
      );
    } catch (causa) {
      setErro(causa instanceof Error ? causa.message : 'Não deu para ler o arquivo.');
    }
  };

  return (
    <div className="painel solto">
      {emAula && <p>{semestreConfig.id} ainda está em aula. Abra {s.id} só depois do último dia.</p>}
      <CamposSemestre s={s} onMudar={setS} />
      <h3>Matérias</h3>
      <p>
        {oficial
          ? `Arquivo com ${oficial.length} matérias: ${mudancas}.`
          : `Sem arquivo, valem as ${catalogo.length} matérias de ${semestreConfig.id}, como previsão.`}
      </p>
      <div className="pares">
        <button type="button" className="contorno" onClick={() => arquivo.current?.click()}>
          {oficial ? 'Trocar arquivo' : 'Usar arquivo com o horário oficial'}
        </button>
        {oficial && (
          <button type="button" className="contorno" onClick={() => setOficial(null)}>
            Tirar arquivo
          </button>
        )}
      </div>
      <input ref={arquivo} type="file" accept=".json,.csv" aria-label="Arquivo do catálogo" hidden onChange={(e) => void ler(e)} />
      <Erro texto={confirmando ? null : erro} />
      <button
        type="button"
        className="cheio inteiro"
        disabled={ocupado}
        onClick={() => {
          const problema = erroDoSemestre(s);
          setErro(problema);
          if (!problema) setConfirmando(true);
        }}
      >
        Abrir {s.id}
      </button>
      {confirmando && (
        <Gaveta titulo={`Abrir ${s.id} para todos?`} onFechar={() => setConfirmando(false)}>
          <ul className="consequencias">
            <li>Aulas de {data(s.dataInicio)} a {data(s.dataFim)}, com {materias.length} matérias.</li>
            <li>A grade de {semestreConfig.id} de cada aluno vai para o histórico. As faltas continuam guardadas.</li>
            <li>Cada aluno começa {s.id} sem matérias e escolhe as novas.</li>
          </ul>
          <Erro texto={erro} />
          <div className="pares">
            <button
              type="button"
              className="cheio"
              disabled={ocupado}
              onClick={() => void enviar(() => publishCatalogUpdate(s, materias), `${s.id} aberto`).then((ok) => ok && onPronto())}
            >
              {ocupado ? 'Abrindo…' : `Abrir ${s.id}`}
            </button>
            <button type="button" className="contorno" disabled={ocupado} onClick={() => setConfirmando(false)}>
              Ainda não
            </button>
          </div>
        </Gaveta>
      )}
    </div>
  );
};

const Catalogo: React.FC = () => {
  const { catalogo, semestreConfig } = useApp().store;
  const [busca, setBusca] = useState('');
  const [editando, setEditando] = useState<CatalogoDisciplina | 'nova' | null>(null);
  const achadas = busca.trim().length > 1 ? searchCatalogoDisciplinas(catalogo, { query: busca, diaSemana: 'all', periodo: 'all' }) : [];
  return (
    <div className="painel solto">
      <p>Se mudar dia, hora ou sala, quem já tem a matéria vê o antes e o depois no Hoje e decide se atualiza. Nome e carga valem só para quem adicionar daqui em diante.</p>
      <label className="campo" style={{ marginTop: 0 }}>
        Procurar matéria
        <input type="search" value={busca} placeholder="Genética, Radiologia…" onChange={(e) => setBusca(e.target.value)} />
      </label>
      {busca.trim().length > 1 && (
        <div>
          {achadas.slice(0, 20).map((c) => (
            <button key={c.id} type="button" className="linha" onClick={() => setEditando(c)}>
              <span>
                {c.nome}
                <span className="apoio">
                  {nomeDoPeriodo(c.periodo)} · {horariosCurtos(c)}
                </span>
              </span>
              <Icone nome="vai" />
            </button>
          ))}
          {achadas.length === 0 && <p>Nada com esse nome.</p>}
        </div>
      )}
      <div className="pares">
        <button type="button" className="contorno" onClick={() => setEditando('nova')}>
          Criar matéria
        </button>
        <button
          type="button"
          className="contorno"
          onClick={() => {
            const { id, nome, dataInicio, dataFim, feriados } = semestreConfig;
            const limpo = catalogo.map(({ updatedAt: _, ...c }) => c);
            baixar(`faltei-catalogo-${id}.json`, JSON.stringify({ semestre: { id, nome, dataInicio, dataFim, feriados }, disciplinas: limpo }, null, 2));
          }}
        >
          Baixar cópia
        </button>
      </div>
      {editando && <EditarDisciplina disciplina={editando === 'nova' ? null : editando} onFechar={() => setEditando(null)} />}
    </div>
  );
};

/** Tela do dono do app. Mexe só no que é de todos: nunca lê matéria, falta ou agenda de aluno. */
const Administracao: React.FC<{ onFechar: () => void }> = ({ onFechar }) => {
  const { semestreConfig, catalogo, todayStr, relatosErro } = useApp().store;
  const checagens = useMemo(
    () => [
      ...(relatosErro
        ? [{ ok: false, titulo: 'Regras do Firebase desatualizadas', texto: 'Publique o arquivo firestore.rules. Até lá, a próxima grade e o limite por número de faltas ficam só no aparelho de cada aluno.' }]
        : []),
      ...checar(semestreConfig, catalogo, todayStr),
    ],
    [catalogo, relatosErro, semestreConfig, todayStr]
  );
  const acabou = momentoDoSemestre(semestreConfig, todayStr) === 'encerrado';
  const blocos = [
    <React.Fragment key="proximo">
      <h2>Abrir {proximoId(semestreConfig.id)}</h2>
      <ProximoSemestre key={`p${semestreConfig.id}`} onPronto={onFechar} />
    </React.Fragment>,
    <React.Fragment key="atual">
      <h2>Datas de {semestreConfig.id}</h2>
      <SemestreAtual key={`a${semestreConfig.id}`} />
    </React.Fragment>,
  ];
  return (
    <Janela classe="cheia" rotulo="Administração" onFechar={onFechar}>
      <div className="pag ajustes">
        <header>
          <h1 tabIndex={-1} data-foco style={{ outline: 'none' }}>
            Administração
          </h1>
          <button type="button" className="redondo" aria-label="Fechar administração" onClick={onFechar}>
            <Icone nome="fecha" />
          </button>
        </header>
        <div className="painel">
          {checagens.map((c) => (
            <div key={c.titulo} className={`checa ${c.ok ? 'ok' : 'nao'}`}>
              <Icone nome={c.ok ? 'ok' : 'depende'} />
              <span>
                {c.titulo}
                <span className="apoio">{c.texto}</span>
              </span>
            </div>
          ))}
        </div>
        <h2>Erros avisados</h2>
        <ErrosAvisados />
        <h2>Recado para todos</h2>
        <Recado />
        {acabou ? blocos : [blocos[1], null]}
        <h2>Catálogo</h2>
        <Catalogo />
        {!acabou && blocos[0]}
        <p className="apoio" style={{ margin: '20px 0' }}>
          Daqui não dá para ver matérias, faltas nem agenda de nenhum aluno. O banco recusa, mesmo para você.
        </p>
      </div>
    </Janela>
  );
};
export default Administracao;
