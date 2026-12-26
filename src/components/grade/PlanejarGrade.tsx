import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../contexto';
import { useTela } from '../../hooks/useAgora';
import { CatalogoDisciplina, Planejamento, UserMateria, VersaoPlano } from '../../types/domain';
import { DIAS } from '../../utils/datas';
import {
  cabem,
  chaveDe,
  comoMateria,
  destrava,
  diasLivres,
  fotoDe,
  horasPorSemana,
  mudaram,
  preRequisitos,
  Sinal,
  sinaisDe,
  Situacoes,
  VERSOES,
} from '../../utils/planejar';
import { avisar } from '../../visual/Aviso';
import { Bicho, Humor } from '../../visual/bicho';
import { Icone } from '../../visual/Icone';
import { MascoteVivo } from '../../visual/Mascote';
import { anima, gotas, parado, tinge } from '../../visual/movimento';
import { corDoHumor } from '../hoje/HeroiHoje';
import { DetalhePlano } from './DetalhePlano';
import { EscolherMaterias, LinhaMateria, nomeDoPeriodo } from './EscolherMaterias';
import { JaPassei } from './JaPassei';
import { EstadoBloco, Miniatura, SemanaPlano } from './SemanaPlano';
import { Sinais } from './Sinais';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const numeroPt = (n: number) => String(n).replace('.', ',');

interface Conta {
  sinais: Map<string, Sinal[]>;
  /** Pares de matérias que se cruzam. */
  choques: number;
  faltam: number;
  dependem: number;
}
function contar(materias: UserMateria[], base: Omit<Situacoes, 'escolhidas'>, semPre: boolean): Conta {
  const sinais = new Map<string, Sinal[]>();
  const pares = new Set<string>();
  let faltam = 0;
  let dependem = 0;
  for (const m of materias) {
    const s = sinaisDe(m, { ...base, escolhidas: materias }).filter((x) => !semPre || x.tipo === 'bate');
    sinais.set(m.id, s);
    for (const x of s) {
      if (x.tipo === 'bate') pares.add([m.id, x.com].sort().join());
      else if (x.tipo === 'falta') faltam += 1;
      else dependem += 1;
    }
  }
  return { sinais, choques: pares.size, faltam, dependem };
}
const batemDe = (c: Conta) => new Set([...c.sinais].filter(([, s]) => s.some((x) => x.tipo === 'bate')).map(([id]) => id));

function veredito(n: number, c: Conta, acabou: boolean): { titulo: string; humor: Humor } {
  if (n === 0) return { titulo: 'Monte sua semana', humor: 'sem_aula' };
  if (c.choques > 0) return { titulo: plural(c.choques, 'horário bate', 'horários batem'), humor: 'critico' };
  if (c.faltam > 0) return { titulo: plural(c.faltam, 'pré-requisito', 'pré-requisitos'), humor: 'critico' };
  if (c.dependem > 0) return { titulo: acabou ? 'Confira o que passou' : 'Cabe, se passar', humor: 'atencao' };
  return { titulo: 'Cabe tudo', humor: 'folga' };
}

/** Salva sozinho a cada toque, então a tela precisa dizer isso. */
const EstadoSalvo: React.FC = () => {
  const { estadoPlano: e, firebaseUser } = useApp().store;
  if (e === 'recusado') return <p className="salvo nao">Não salvou. Tente de novo.</p>;
  if (e === 'aparelho')
    return (
      <p className="salvo">
        <Icone nome="ok" />
        Salvo neste aparelho. Vai para a sua conta quando o servidor aceitar.
      </p>
    );
  return (
    <p className="salvo">
      {e === 'salvo' && <Icone nome="ok" />}
      {e === 'salvando' ? 'Salvando…' : firebaseUser ? 'Salvo na sua conta' : 'Salvo neste aparelho'}
    </p>
  );
};

/** Teste da próxima grade. Avisa e nunca impede; não mexe na grade atual nem no saldo. */
export const PlanejarGrade: React.FC<{ seg: React.ReactNode; onUsada: () => void }> = ({ seg, onUsada }) => {
  const { store } = useApp();
  const { catalogo, plano, mudarPlano, semestreConfig, todayStr, materias, materiasAnteriores } = store;
  const largo = useTela('(min-width: 768px)');
  const duasColunas = useTela('(min-width: 1100px)');
  const [passei, setPassei] = useState(false);
  const [aberta, setAberta] = useState<string | null>(null);
  const [previa, setPrevia] = useState<CatalogoDisciplina | null>(null);
  const [modo, setModo] = useState<'periodo' | 'cabe'>('periodo');
  const [quantas, setQuantas] = useState(8);
  const [usando, setUsando] = useState(false);
  const cartao = useRef<HTMLElement>(null);
  const bicho = useRef<Bicho>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  const oficial = semestreConfig.id === plano.para;
  const acabou = oficial || todayStr > semestreConfig.dataFim;
  const porChave = useMemo(() => new Map(catalogo.map((c) => [chaveDe(c), c])), [catalogo]);
  const emCurso = useMemo(() => {
    if (!oficial) return materias;
    const ultimo = materiasAnteriores.map((m) => m.semestreId).sort().pop();
    return materiasAnteriores.filter((m) => m.semestreId === ultimo);
  }, [materias, materiasAnteriores, oficial]);
  const base = useMemo(() => {
    const feitas = new Set(plano.feitas);
    return { feitas, cursando: new Set(emCurso.map(chaveDe).filter((k) => !feitas.has(k))), acabou };
  }, [acabou, emCurso, plano.feitas]);
  // Sem resposta ainda, e longe do 1º período: apontar tudo como pendente seria chute.
  const semResposta = plano.feitas.length === 0 && !emCurso.some((m) => m.periodo === '1');

  const versoes = useMemo(
    () =>
      Object.fromEntries(
        VERSOES.map((v) => {
          const ms = plano.planos[v].flatMap((k) => porChave.get(k) ?? []).map(comoMateria);
          return [v, { ms, conta: contar(ms, base, semResposta) }];
        })
      ) as Record<VersaoPlano, { ms: UserMateria[]; conta: Conta }>,
    [base, plano.planos, porChave, semResposta]
  );
  const { ms: escolhidas, conta } = versoes[plano.aberto];
  const estados = useMemo(
    () => new Map<string, EstadoBloco>(escolhidas.map((m) => [m.id, conta.sinais.get(m.id)?.[0]?.tipo ?? ''])),
    [conta, escolhidas]
  );
  const s = useMemo<Situacoes>(() => ({ ...base, escolhidas }), [base, escolhidas]);
  const sinais = useCallback(
    (c: CatalogoDisciplina) => sinaisDe(c, s).filter((x) => !semResposta || x.tipo === 'bate'),
    [s, semResposta]
  );
  const sugestoes = useMemo(() => (modo === 'cabe' ? cabem(catalogo, s) : []), [catalogo, modo, s]);
  const v = veredito(escolhidas.length, conta, acabou);
  const livres = diasLivres(escolhidas);
  const resumo =
    escolhidas.length === 0
      ? 'Escolha as matérias e veja a semana se formar.'
      : [
          conta.choques > 0 && conta.faltam > 0 ? `${conta.faltam} sem pré-requisito` : '',
          plural(escolhidas.length, 'matéria', 'matérias'),
          `${numeroPt(horasPorSemana(escolhidas))}h por semana`,
          livres.length > 0 && livres.length < 5
            ? `${new Intl.ListFormat('pt-BR').format(livres.map((d) => DIAS[d]))} livre${livres.length > 1 ? 's' : ''}`
            : '',
        ]
          .filter(Boolean)
          .join(' · ');

  const antes = useRef({ titulo: v.titulo, n: escolhidas.length });
  useLayoutEffect(() => {
    tinge(cartao.current, corDoHumor(v.humor));
    const { titulo: t, n } = antes.current;
    antes.current = { titulo: v.titulo, n: escolhidas.length };
    if (t === v.titulo) return;
    anima(titulo.current, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 360 });
    bicho.current?.reage();
    if (v.humor === 'folga' && n > 0) {
      const r = cartao.current!.getBoundingClientRect();
      if (r.bottom > 0) gotas(r.right - 90, r.bottom - 10, 12, 130);
    }
  }, [escolhidas.length, v.humor, v.titulo]);

  const mudar = useCallback(
    (tirar: string[], por: CatalogoDisciplina[]) =>
      mudarPlano((p) => {
        const fora = new Set([...tirar, ...por.map(chaveDe)]);
        return {
          ...p,
          planos: { ...p.planos, [p.aberto]: [...p.planos[p.aberto].filter((k) => !fora.has(k)), ...por.map(chaveDe)].slice(0, 40) },
          fotos: { ...p.fotos, ...Object.fromEntries(por.map((c) => [chaveDe(c), fotoDe(c)])) },
        };
      }),
    [mudarPlano]
  );
  const marcar = (ids: string[], liga: boolean) => {
    const cs = catalogo.filter((c) => ids.includes(c.id));
    if (liga) mudar([], cs);
    else mudar(cs.map(chaveDe), []);
    navigator.vibrate?.(8);
  };
  const comDesfazer = (texto: string, novo: (p: Planejamento) => Planejamento) => {
    const era = plano;
    mudarPlano(novo);
    avisar(texto, () => mudarPlano(() => era));
  };

  // No celular, versões vazias e semana em branco só empurrariam a escolha para baixo.
  const comecou = VERSOES.some((x) => versoes[x].ms.length > 0);
  const marcadas = useMemo(() => new Set(escolhidas.map((m) => m.id)), [escolhidas]);
  const obrigatorias = catalogo.filter((c) => c.periodo !== 'optativa');
  const passou = obrigatorias.filter((c) => base.feitas.has(chaveDe(c))).length;
  const novas = oficial ? mudaram(plano, catalogo) : [];
  const sumiram = oficial ? plano.planos[plano.aberto].filter((k) => !porChave.has(k)).length : 0;
  const comAviso = escolhidas.filter((m) => conta.sinais.get(m.id)!.length > 0);
  const detalhe = aberta ? catalogo.find((c) => c.id === aberta && marcadas.has(c.id)) : undefined;
  const trocas = useMemo(() => {
    if (!detalhe) return [];
    const pede = new Set(preRequisitos(chaveDe(detalhe)).map((nome) => chaveDe({ nome })));
    const peso = (c: CatalogoDisciplina) => (pede.has(chaveDe(c)) ? 0 : c.periodo === detalhe.periodo ? 1 : 2);
    return cabem(catalogo, { ...s, escolhidas: escolhidas.filter((m) => m.id !== detalhe.id) })
      .filter((c) => c.id !== detalhe.id)
      .sort((a, b) => peso(a) - peso(b))
      .slice(0, 4);
  }, [catalogo, detalhe, escolhidas, s]);

  const extra = (c: CatalogoDisciplina) => {
    const k = chaveDe(c);
    if (base.feitas.has(k)) return <span className="sinal ok"><Icone nome="ok" />Você já passou</span>;
    const n = destrava(k).size;
    return (
      <>
        {base.cursando.has(k) && <span className="apoio">{acabou ? 'Era deste semestre' : 'Você está cursando'}</span>}
        <Sinais curto sinais={sinais(c)} />
        {n > 0 && (
          <span className="sinal libera">
            <Icone nome="libera" />
            Libera {plural(n, 'matéria', 'matérias')}
          </span>
        )}
      </>
    );
  };

  const usar = async () => {
    setUsando(true);
    try {
      const n = await store.importarMaterias(escolhidas.map((m) => m.id));
      mudarPlano((p) => ({ ...p, usado: true }));
      avisar(`${plural(n ?? 0, 'matéria', 'matérias')} na grade de ${semestreConfig.id}`);
      onUsada();
    } catch {
      avisar('Não deu para usar a grade. Tente de novo.');
      setUsando(false);
    }
  };

  const jaPassou = (
    <>
      <button type="button" className="painel passei" onClick={() => setPassei(true)}>
        <span className="tanque">
          <i style={{ '--n': `${Math.round((passou / Math.max(1, obrigatorias.length)) * 100)}%` } as React.CSSProperties} />
        </span>
        <span>
          {passou > 0 ? `Você já passou em ${plural(passou, 'matéria', 'matérias')}` : 'O que você já passou?'}
          <span className="apoio">
            {passou > 0
              ? `Faltam ${obrigatorias.length - passou} obrigatórias até o 8º período`
              : 'Responda para ver os pré-requisitos'}
          </span>
        </span>
        <Icone nome="vai" />
      </button>
      {acabou && base.cursando.size > 0 && (
        <section className="painel solto">
          <h2>Passou em tudo neste semestre?</h2>
          <div className="pares">
            <button
              type="button"
              className="cheio"
              onClick={() =>
                comDesfazer('Matérias do semestre marcadas', (p) => ({ ...p, feitas: [...new Set([...p.feitas, ...base.cursando])] }))
              }
            >
              Passei em tudo
            </button>
            <button type="button" className="contorno" onClick={() => setPassei(true)}>
              Escolher
            </button>
          </div>
        </section>
      )}

    </>
  );

  return (
    <div className="pag plano" data-testid="planejar">
      <header>
        <h1>Grade de {plano.para}</h1>
      </header>
      {seg}
      <div className="planoCols">
        <div>
          <section className="cartaoPlano" ref={cartao} aria-live="polite">
            <div>
              <h2 ref={titulo}>{v.titulo}</h2>
              <p>{resumo}</p>
              {comecou && <EstadoSalvo />}
            </div>
            <MascoteVivo humor={v.humor} ref={bicho} />
            <span className="mar" />
          </section>

          {!duasColunas && jaPassou}
          {novas.length > 0 && (
            <section className="painel solto" role="status">
              <h2>O horário oficial saiu</h2>
              <p>
                {plural(novas.length, 'matéria sua mudou', 'matérias suas mudaram')} de horário:{' '}
                {novas.map((c) => c.nome).join(', ')}.
              </p>
              <button
                type="button"
                className="texto"
                onClick={() =>
                  mudarPlano((p) => ({
                    ...p,
                    fotos: { ...p.fotos, ...Object.fromEntries(novas.map((c) => [chaveDe(c), fotoDe(c)])) },
                  }))
                }
              >
                Entendi
              </button>
            </section>
          )}
          {sumiram > 0 && (
            <p className="painel solto">
              {plural(sumiram, 'matéria desta versão não está', 'matérias desta versão não estão')} no horário de {plano.para}.
            </p>
          )}

          {comecou && (
            <div className="versoes" role="group" aria-label="Versões da grade">
              {VERSOES.map((x) => {
                const { ms, conta: c } = versoes[x];
                const avisos = c.choques + c.faltam;
                return (
                  <button key={x} type="button" aria-pressed={x === plano.aberto} onClick={() => mudarPlano((p) => ({ ...p, aberto: x }))}>
                    <b>{x}</b>
                    <Miniatura materias={ms} batem={batemDe(c)} />
                    <small>
                      {ms.length === 0 ? 'Vazia' : avisos > 0 ? plural(avisos, 'aviso', 'avisos') : `${numeroPt(horasPorSemana(ms))}h`}
                    </small>
                  </button>
                );
              })}
            </div>
          )}
          {(comecou || duasColunas) && (
            <>
              <SemanaPlano
                materias={escolhidas}
                estados={estados}
                previa={previa && !marcadas.has(previa.id) ? comoMateria(previa) : null}
                versao={plano.aberto}
                largo={largo}
                onAbrir={setAberta}
              />
              <p className="apoio fonte">
                {oficial ? `Horário oficial de ${plano.para}.` : `Previsão pelos horários de ${semestreConfig.id}. O oficial pode mudar.`}
              </p>
            </>
          )}

          {oficial && escolhidas.length > 0 && (
            <button type="button" className="cheio inteiro usar" disabled={usando} onClick={() => void usar()}>
              Usar a grade {plano.aberto} em {plano.para}
            </button>
          )}
          {escolhidas.length > 0 && (
            <div className="chips">
              {VERSOES.filter((x) => x !== plano.aberto).map((x) => (
                <button
                  key={x}
                  type="button"
                  onClick={() =>
                    comDesfazer(`Versão ${plano.aberto} copiada para ${x}`, (p) => ({
                      ...p,
                      planos: { ...p.planos, [x]: p.planos[p.aberto] },
                      aberto: x,
                    }))
                  }
                >
                  Copiar para {x}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  comDesfazer(`Versão ${plano.aberto} limpa`, (p) => ({ ...p, planos: { ...p.planos, [p.aberto]: [] } }))
                }
              >
                Limpar
              </button>
            </div>
          )}

          {comAviso.length > 0 && (
            <section className="painel avisosP">
              <h2>Para resolver</h2>
              {comAviso.map((m) => (
                <button key={m.id} type="button" className="linha" onClick={() => setAberta(m.id)}>
                  <span>
                    {m.nome}
                    <Sinais curto sinais={conta.sinais.get(m.id)!} />
                  </span>
                  <Icone nome="vai" />
                </button>
              ))}
            </section>
          )}
        </div>

        <div>
          {duasColunas && jaPassou}

          <section className="painel solto escolher">
            <h2>Escolher matérias</h2>
            <div className="seg" role="group" aria-label="Como procurar">
              <button type="button" aria-pressed={modo === 'periodo'} onClick={() => setModo('periodo')}>
                Por período
              </button>
              <button type="button" aria-pressed={modo === 'cabe'} onClick={() => setModo('cabe')}>
                O que cabe
              </button>
            </div>
            {modo === 'periodo' ? (
              <EscolherMaterias
                busca
                catalogo={catalogo}
                marcadas={marcadas}
                inicial={null}
                onMarcar={marcar}
                extra={extra}
                onPrevia={setPrevia}
              />
            ) : (
              <>
                <p className="apoio" style={{ margin: '12px 0 4px' }}>
                  {sugestoes.length > 0
                    ? 'Sem bater com nada. Primeiro, as que mais liberam o curso.'
                    : 'Nada mais cabe nesta semana.'}
                </p>
                {sugestoes.slice(0, quantas).map((c) => (
                  <LinhaMateria
                    key={c.id}
                    c={c}
                    marcada={false}
                    onPrevia={setPrevia}
                    onMarcar={() => {
                      setPrevia(null);
                      marcar([c.id], true);
                    }}
                    extra={
                      <>
                        <span className="apoio">{nomeDoPeriodo(c.periodo)}</span>
                        {extra(c)}
                      </>
                    }
                  />
                ))}
                {sugestoes.length > quantas && (
                  <button type="button" className="texto todas" onClick={() => setQuantas((n) => n + 12)}>
                    Mostrar mais {Math.min(12, sugestoes.length - quantas)}
                  </button>
                )}
              </>
            )}
            {!duasColunas && escolhidas.length > 0 && (
              <div className="grudado">
                <button
                  type="button"
                  className="barraPlano"
                  aria-label="Ver a semana"
                  onClick={() => window.scrollTo({ top: 0, behavior: parado() ? 'instant' : 'smooth' })}
                >
                  <Miniatura materias={escolhidas} batem={batemDe(conta)} />
                  <span>
                    {v.titulo}
                    <small>
                      {plural(escolhidas.length, 'matéria', 'matérias')} · {numeroPt(horasPorSemana(escolhidas))}h
                    </small>
                  </span>
                  <Icone nome="volta" />
                </button>
              </div>
            )}
          </section>
          {!oficial && (
            <p className="apoio fonte">
              Isto é um teste: não muda sua grade atual, não faz matrícula e não diz se há vaga. Quando sair o horário de{' '}
              {plano.para}, ela entra com um toque.
            </p>
          )}
        </div>
      </div>

      {passei && (
        <JaPassei
          catalogo={catalogo}
          feitas={base.feitas}
          doSemestre={new Set(emCurso.map(chaveDe))}
          acabou={acabou}
          onMudar={(feitas) => mudarPlano((p) => ({ ...p, feitas: feitas.slice(0, 120) }))}
          onFechar={() => setPassei(false)}
        />
      )}
      {detalhe && (
        <DetalhePlano
          key={detalhe.id}
          c={detalhe}
          sinais={conta.sinais.get(detalhe.id) ?? []}
          catalogo={catalogo}
          trocas={trocas}
          onFechar={() => setAberta(null)}
          onTrocar={(por) => {
            setAberta(null);
            comDesfazer(`${por.nome} no lugar`, (p) => ({
              ...p,
              planos: { ...p.planos, [p.aberto]: p.planos[p.aberto].map((k) => (k === chaveDe(detalhe) ? chaveDe(por) : k)) },
              fotos: { ...p.fotos, [chaveDe(por)]: fotoDe(por) },
            }));
          }}
          onTirar={() => {
            setAberta(null);
            comDesfazer(`${detalhe.nome} saiu`, (p) => ({
              ...p,
              planos: { ...p.planos, [p.aberto]: p.planos[p.aberto].filter((k) => k !== chaveDe(detalhe)) },
            }));
          }}
        />
      )}
    </div>
  );
};
