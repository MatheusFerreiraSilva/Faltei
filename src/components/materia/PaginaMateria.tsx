import React, { Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../contexto';
import { useAgora } from '../../hooks/useAgora';
import { UserFalta, UserMateria } from '../../types/domain';
import { addDaysIso, getDayAttendanceOptions, getEffectiveFaltaHoras } from '../../utils/attendance';
import { AulaDoDia, aulasDoDia, registrosDe } from '../../utils/aulas';
import { dataCurta, DIAS, maiuscula } from '../../utils/datas';
import { descreverRegra, RegraFalta, regraValida } from '../../utils/regra';
import { momentoDoSemestre } from '../../utils/semestre';
import { fraseFinal, numeroPt, situacao } from '../../utils/situacao';
import { avisar } from '../../visual/Aviso';
import { Icone } from '../../visual/Icone';
import { Gaveta, Janela } from '../../visual/Janela';
import { cascata, tinge } from '../../visual/movimento';
import { RegistroAula } from '../aula/RegistroAula';
import { corDoHumor } from '../hoje/HeroiHoje';
import { RegraEditor } from '../RegraEditor';

const AcheiErro = React.lazy(() => import('../AcheiErro'));

const regraDe = (m: UserMateria): RegraFalta => ({
  regraModo: m.regraModo,
  cargaHorariaTotal: m.cargaHorariaTotal || 64,
  percentualLimite: m.percentualLimite || 25,
  cotaIsoladaPorDia: m.cotaIsoladaPorDia || false,
  encontrosTotaisSemestre: m.encontrosTotaisSemestre || 30,
  ...(m.limiteFaltas !== undefined ? { limiteFaltas: m.limiteFaltas } : {}),
  ...(m.horasSemanais !== undefined ? { horasSemanais: m.horasSemanais } : {}),
});

const TURNO = { turno_manha: 'de manhã', turno_tarde: 'à tarde', turno_noite: 'à noite' } as const;
function rotulo(f: UserFalta): string {
  if (f.tipo === 'sem_aula') return 'Não teve aula';
  const turno = f.tipoFalta && f.tipoFalta in TURNO ? ` ${TURNO[f.tipoFalta as keyof typeof TURNO]}` : '';
  return `${f.tipo === 'programada' ? 'Falta marcada' : 'Falta'}${turno}, ${numeroPt(getEffectiveFaltaHoras(f))}h`;
}

const OutraData: React.FC<{ materia: UserMateria; onFechar: () => void }> = ({ materia, onFechar }) => {
  const { store } = useApp();
  const { semestreConfig: semestre, todayStr } = store;
  const limite = (d: string) => (d < semestre.dataInicio ? semestre.dataInicio : d > semestre.dataFim ? semestre.dataFim : d);
  // Abre na última aula que já aconteceu: é a que a pessoa costuma ter esquecido.
  const [data, setData] = useState(() => {
    const teto = limite(todayStr);
    for (let d = teto; d >= semestre.dataInicio; d = addDaysIso(d, -1))
      if (aulasDoDia([materia], semestre, d).length) return d;
    return teto;
  });
  const doDia = data ? aulasDoDia([materia], semestre, data)[0] : undefined;
  const aula: AulaDoDia = doDia ?? {
    materia,
    inicio: '00:00',
    fim: '23:59',
    blocos: [],
    horas: getDayAttendanceOptions(materia, data || todayStr).totalHorasDia,
    local: '',
  };
  return (
    <Gaveta titulo="Registrar em outro dia" onFechar={onFechar}>
      <label className="campo" style={{ marginBottom: 14 }}>
        Data
        <input
          type="date"
          value={data}
          min={semestre.dataInicio}
          max={semestre.dataFim}
          onChange={(e) => setData(e.target.value)}
        />
      </label>
      {data && !doDia && (
        <p className="apoio" style={{ marginBottom: 12 }}>
          Esta matéria não tem aula nesse dia. Registre só se foi reposição.
        </p>
      )}
      {data && <RegistroAula key={data} aula={aula} data={data} />}
    </Gaveta>
  );
};

/** Tudo de uma matéria: saldo, regra, histórico e próximas aulas. */
export const DetalheMateria: React.FC<{ id: string; onFechar: () => void }> = ({ id, onFechar }) => {
  const { store, statsDe, apagar, mudarTipo, simular } = useApp();
  const agora = useAgora();
  const { todayStr: hoje, semestreConfig: semestre, faltas } = store;
  const [regra, setRegra] = useState<RegraFalta | null>(null);
  const [gaveta, setGaveta] = useState<'data' | 'excluir' | 'erro' | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const topo = useRef<HTMLElement>(null);
  const raiz = useRef<HTMLDivElement>(null);
  const s = statsDe(id);
  const c = s && situacao(s);

  useLayoutEffect(() => tinge(topo.current, corDoHumor(c?.humor ?? 'folga')), [c?.humor]);
  useLayoutEffect(() => cascata(raiz.current), []);

  const materia = s?.materia;
  const proximas = useMemo(() => {
    const achadas: string[] = [];
    if (!materia) return achadas;
    const inicio = hoje < semestre.dataInicio ? semestre.dataInicio : addDaysIso(hoje, 1);
    for (let d = inicio; d <= semestre.dataFim && achadas.length < 3; d = addDaysIso(d, 1))
      if (aulasDoDia([materia], semestre, d).length && !registrosDe(faltas, materia.id, d).length) achadas.push(d);
    return achadas;
  }, [faltas, hoje, materia, semestre]);

  if (!s || !c || !materia) return null;
  const historico = faltas.filter((f) => f.materiaId === id).sort((a, b) => b.data.localeCompare(a.data));
  const isolada = materia.cotaIsoladaPorDia && s.subCotasPorDia.length > 0;

  const salvarRegra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regra || !regraValida(regra)) return;
    const antes = regraDe(materia);
    setOcupado(true);
    try {
      await store.updateMateria(id, regra);
      setRegra(null);
      avisar('Regra salva', () => void store.updateMateria(id, antes));
    } catch {
      avisar('Não deu para salvar. Tente de novo.');
    } finally {
      setOcupado(false);
    }
  };
  const excluir = async () => {
    setOcupado(true);
    try {
      await store.deleteMateria(id);
      setGaveta(null);
      onFechar();
      avisar('Matéria excluída');
    } catch {
      avisar('Não deu para excluir. Tente de novo.');
      setOcupado(false);
    }
  };
  const jaPassou = (f: UserFalta) =>
    f.data < hoje || (f.data === hoje && agora >= (aulasDoDia([materia], semestre, hoje)[0]?.fim ?? '23:59'));

  return (
    <div className="det" ref={raiz}>
      <header ref={topo}>
        <button type="button" className="redondo" aria-label="Voltar" onClick={onFechar}>
          <Icone nome="volta" />
        </button>
        <h1 tabIndex={-1} data-foco>
          {materia.nome}
        </h1>
        <div className="grande num">
          {c.numero}
          <span className="uni">{c.unidade}</span>
        </div>
        <p>{momentoDoSemestre(semestre, hoje) === 'encerrado' ? fraseFinal(s) : c.frase}</p>
        <span className="mar" style={{ height: 36 + c.fracao * 26 }} aria-hidden="true" />
      </header>
      <div className="folha">
        {regra ? (
          <form className="regra ed" onSubmit={salvarRegra}>
            <RegraEditor
              materia={materia}
              regra={regra}
              onChange={setRegra}
              semestre={semestre}
              faltas={faltas}
              todayStr={hoje}
              comparar
            />
            <div className="pares">
              <button type="submit" className="cheio" disabled={ocupado || !regraValida(regra)}>
                Salvar regra
              </button>
              <button type="button" className="contorno" onClick={() => setRegra(null)}>
                Cancelar
              </button>
            </div>
          </form>
        ) : (
          <div className="regra">
            <p className="apoio">Regra desta matéria</p>
            <p className="frase">{descreverRegra(materia)}</p>
            <button type="button" className="texto" style={{ padding: 0 }} onClick={() => setRegra(regraDe(materia))}>
              Mudar a regra
            </button>
          </div>
        )}

        {isolada && (
          <div className="bloco">
            <h2>Saldo de cada dia</h2>
            {s.subCotasPorDia.map((d) => (
              <div key={d.diaSemana} className="linha">
                <span>{maiuscula(DIAS[d.diaSemana])}</span>
                <span className="num">
                  {numeroPt(d.restantesHoras)}h de {numeroPt(d.limiteHoras)}h
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="bloco">
          <div className="diaVisto">
            <h2>Histórico</h2>
            <button type="button" className="texto" style={{ paddingRight: 0 }} onClick={() => setGaveta('data')}>
              Registrar outro dia
            </button>
          </div>
          <ul className="tempo">
            {historico.map((f) => (
              <li key={f.id} className={f.tipo === 'programada' ? 'prog' : f.tipo === 'sem_aula' ? 'livre' : ''}>
                <span>
                  {maiuscula(dataCurta(f.data))}
                  <span className="apoio" style={{ display: 'block' }}>
                    {rotulo(f)}
                  </span>
                </span>
                <span className="setas">
                  {f.tipo === 'programada' && jaPassou(f) && (
                    <button type="button" className="texto" onClick={() => mudarTipo(f, 'falta', 'Falta confirmada')}>
                      Faltei
                    </button>
                  )}
                  <button
                    type="button"
                    className="texto"
                    aria-label={`Apagar registro de ${dataCurta(f.data)}`}
                    onClick={() => apagar([f], f.tipo === 'sem_aula' ? 'Marcação desfeita' : 'Falta desfeita')}
                  >
                    Apagar
                  </button>
                </span>
              </li>
            ))}
            {historico.length === 0 && (
              <li className="livre">
                <span>Nenhuma falta até agora</span>
              </li>
            )}
          </ul>
        </div>

        {proximas.length > 0 && (
          <div className="bloco">
            <h2>Próximas aulas</h2>
            <ul className="tempo">
              {proximas.map((d) => (
                <li key={d} className="livre">
                  <span>{maiuscula(dataCurta(d))}</span>
                  <button
                    type="button"
                    className="texto"
                    aria-label={`Simular falta em ${dataCurta(d)}`}
                    onClick={() => simular([d])}
                  >
                    Posso faltar?
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          className="texto"
          style={{ padding: 0, marginTop: 28, display: 'block' }}
          onClick={() => setGaveta('erro')}
        >
          Achei um erro nesta matéria
        </button>
        <button
          type="button"
          className="texto perigo"
          style={{ padding: 0 }}
          onClick={() => setGaveta('excluir')}
        >
          Excluir matéria
        </button>
      </div>

      {gaveta === 'erro' && (
        <Suspense fallback={null}>
          <AcheiErro materia={materia} onFechar={() => setGaveta(null)} />
        </Suspense>
      )}
      {gaveta === 'data' && <OutraData materia={materia} onFechar={() => setGaveta(null)} />}
      {gaveta === 'excluir' && (
        <Gaveta titulo="Excluir matéria?" onFechar={() => setGaveta(null)}>
          <p style={{ margin: '8px 0 18px' }}>
            {materia.nome} sai da sua grade, junto com as faltas e as provas dela. Não dá para desfazer.
          </p>
          <div className="pares">
            <button type="button" className="cheio" disabled={ocupado} onClick={excluir}>
              Excluir
            </button>
            <button type="button" className="contorno" onClick={() => setGaveta(null)}>
              Manter
            </button>
          </div>
        </Gaveta>
      )}
    </div>
  );
};

/** Página da matéria: tela cheia no celular, painel à direita no tablet. */
export const PaginaMateria: React.FC<{ id: string; onFechar: () => void }> = ({ id, onFechar }) => (
  <Janela classe="pagina" rotulo="Matéria" onFechar={onFechar}>
    <DetalheMateria id={id} onFechar={onFechar} />
  </Janela>
);
