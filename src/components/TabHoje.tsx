import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../contexto';
import { useAgora } from '../hooks/useAgora';
import { useFollowToday } from '../hooks/useTodayStr';
import { addDaysIso } from '../utils/attendance';
import { AulaDoDia, aulasDoDia, detalheDoEvento, registrosDe, resumoDaSemana, tituloDoEvento } from '../utils/aulas';
import { dataRelativa, hora } from '../utils/datas';
import { pedirCena } from '../utils/cenas';
import { diaSemAula, momentoDoSemestre } from '../utils/semestre';
import { situacao } from '../utils/situacao';
import { Humor } from '../visual/bicho';
import { Icone } from '../visual/Icone';
import { anima, cascata, parado } from '../visual/movimento';
import { ListaAulas } from './aula/ListaAulas';
import { FaixaDias } from './hoje/FaixaDias';
import { HorarioNovo } from './hoje/HorarioNovo';
import { HeroiHoje } from './hoje/HeroiHoje';
import { RecadoGeral } from './hoje/RecadoGeral';
import { ResultadoFinal } from './hoje/ResultadoFinal';
import { CartaoSemana } from './semana/CartaoSemana';

const ImportarPeriodo = React.lazy(() => import('./grade/ImportarPeriodo').then((m) => ({ default: m.ImportarPeriodo })));

export const TabHoje: React.FC<{ onFoco: (materiaId: string | null) => void }> = ({ onFoco }) => {
  const { store, stats, statsDe, abrirMateria, abrirDia, abrirAjustes, editarGrade } = useApp();
  const { todayStr: hoje, semestreConfig: semestre, materias, faltas, eventos } = store;
  const agora = useAgora();
  const [dia, setDia] = useState(hoje);
  // undefined: o app escolhe a aula em foco; null: a pessoa recolheu todas.
  const [aberta, setAberta] = useState<string | null | undefined>(undefined);
  const corpo = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  useFollowToday(hoje, setDia);

  const aulas = useMemo(() => aulasDoDia(materias, semestre, dia), [materias, semestre, dia]);
  const resumo = useMemo(
    () => resumoDaSemana({ hoje, semestre, materias, faltas, eventos, stats }),
    [eventos, faltas, hoje, materias, semestre, stats]
  );
  const proxima = useMemo(() => {
    for (let i = 1, d = dia; i < 200 && d <= semestre.dataFim; i += 1) {
      d = addDaysIso(dia, i);
      const [a] = aulasDoDia(materias, semestre, d);
      if (a) return { data: d, aula: a };
    }
    return null;
  }, [dia, materias, semestre]);

  const passou = (a: AulaDoDia) => dia < hoje || agora >= a.fim;
  const padrao = dia < hoje ? aulas[0] : (aulas.find((a) => !passou(a)) ?? aulas[aulas.length - 1]);
  const foco = aberta === null ? undefined : (aulas.find((a) => a.materia.id === aberta) ?? padrao);
  const topo = foco ?? padrao;
  const s = topo && statsDe(topo.materia.id);
  const c = s && situacao(s);
  const livre = diaSemAula(dia, semestre);
  const encerrado = dia === hoje && momentoDoSemestre(semestre, hoje) === 'encerrado';
  const marcada = topo && registrosDe(faltas, topo.materia.id, dia).some((f) => f.tipo === 'programada');
  const humor: Humor = !c ? 'sem_aula' : c.humor === 'folga' && marcada ? 'programado' : c.humor;
  const valor = s ? (s.excedidoPor > 0 ? -s.excedidoPor : s.restanteLivre) : 0;

  useEffect(() => {
    onFoco(topo?.materia.id ?? null);
  }, [onFoco, topo?.materia.id]);

  // A cena curta entra quando esta falta levou a matéria ao limite.
  const antes = useRef({ id: topo?.materia.id, estado: c?.estado, valor });
  useEffect(() => {
    const a = antes.current;
    antes.current = { id: topo?.materia.id, estado: c?.estado, valor };
    if (!topo || !c || a.id !== topo.materia.id || valor >= a.valor) return;
    const apertou = c.humor === 'critico' && (a.estado === 'folga' || a.estado === 'atencao');
    const acabou = c.estado === 'limite' && a.estado !== 'passou';
    if (!apertou && !acabou) return;
    const tipo = acabou ? 'limite' : 'critica';
    pedirCena({ tipo, situacao: c, nome: topo.materia.nome }, `${tipo}:${topo.materia.id}`, !parado());
  });

  useLayoutEffect(() => {
    cascata(corpo.current);
    anima(corpo.current, [{ transform: 'translateY(120px)' }, { transform: 'none' }], { duration: 700 });
  }, []);

  const irPara = (novo: string) => {
    if (novo === dia) return;
    const lado = novo > dia ? 1 : -1;
    setDia(novo);
    setAberta(undefined);
    requestAnimationFrame(() =>
      anima(lista.current, [{ opacity: 0, transform: `translateX(${lado * 60}px)` }, { opacity: 1, transform: 'none' }], { duration: 420 })
    );
  };

  if (materias.length === 0)
    return (
      <>
        <HeroiHoje
          materiaId={null}
          valor={0}
          numero="Olá!"
          frase="Escolha seu período. As matérias já vêm com horário e limite."
          humor="sem_aula"
          nivel={1}
          onAjustes={abrirAjustes}
        />
        <div className="folha" ref={corpo}>
          <div className="primeira">
            <RecadoGeral />
            <h2>Qual é o seu período?</h2>
            <Suspense fallback={null}>
              <ImportarPeriodo />
            </Suspense>
            <button type="button" className="texto" onClick={editarGrade}>
              Montar de outro jeito
            </button>
          </div>
        </div>
      </>
    );

  const palavra = livre
    ? { antes: 'Férias', encerrado: 'Férias', feriado: 'Feriado', domingo: 'Domingo' }[livre.motivo]
    : 'Sem aula';
  const semAulaTexto = !livre
    ? 'Seu saldo não muda.'
    : livre.motivo === 'feriado'
      ? `${livre.titulo.replace('Feriado: ', '')}. Seu saldo não muda.`
      : livre.motivo === 'domingo'
        ? 'Seu saldo não muda.'
        : livre.texto;
  const evento = eventos
    .filter((e) => e.data >= hoje && e.tipo !== 'sem_aula')
    .sort((a, b) => a.data.localeCompare(b.data))[0];

  return (
    <>
      <HeroiHoje
        materiaId={topo?.materia.id ?? null}
        valor={valor}
        numero={c ? c.numero : palavra}
        unidade={c?.unidade}
        frase={c && topo ? `${c.frase}. ${topo.materia.nome}` : semAulaTexto}
        humor={humor}
        nivel={c?.fracao ?? 1}
        onAjustes={abrirAjustes}
      />
      <div className="folha" ref={corpo}>
        <div>
          <RecadoGeral />
          <HorarioNovo />
          <FaixaDias dia={dia} onDia={irPara} />
          {encerrado && aulas.length === 0 ? (
            <ResultadoFinal />
          ) : aulas.length > 0 ? (
            <ListaAulas
              ref={lista}
              aulas={aulas}
              data={dia}
              aberta={foco?.materia.id ?? null}
              onAbrir={setAberta}
            />
          ) : proxima && dia === hoje ? (
            <div className="bloco">
              <h2>Próxima aula</h2>
              <button
                type="button"
                className="linha"
                onClick={(e) => abrirMateria(proxima.aula.materia.id, e.currentTarget)}
              >
                <span>
                  {proxima.aula.materia.nome}
                  <span className="apoio">
                    {[dataRelativa(proxima.data, hoje), hora(proxima.aula.inicio), proxima.aula.local]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </span>
                <Icone nome="vai" />
              </button>
            </div>
          ) : (
            <p className="apoio" style={{ padding: '14px 0 20px' }}>
              Nenhuma aula sua neste dia.
            </p>
          )}
        </div>
        <div className="pilha">
          {!encerrado && <CartaoSemana resumo={resumo} foraDoTopo={topo?.materia.id} />}
          {evento && (
            <div className="bloco">
              <h2>Próxima prova ou entrega</h2>
              <button type="button" className="linha" onClick={() => abrirDia(evento.data)}>
                <span>
                  {tituloDoEvento(evento)}
                  <span className="apoio">
                    {[dataRelativa(evento.data, hoje), detalheDoEvento(evento)].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <Icone nome="vai" />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
