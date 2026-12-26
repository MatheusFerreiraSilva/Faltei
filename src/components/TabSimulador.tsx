import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../contexto';
import { addDaysIso, getDiaSemanaFromIso } from '../utils/attendance';
import { quaisCenas } from '../utils/cenas';
import { aulasDoDia, tituloDoEvento } from '../utils/aulas';
import { dataCurta, diaCurto, faixaDeDias, maiuscula, numeroDoDia } from '../utils/datas';
import { emenda, simularDias, veredito } from '../utils/simulacao';
import { numeroPt, situacao } from '../utils/situacao';
import { Bicho } from '../visual/bicho';
import { Gaveta } from '../visual/Janela';
import { MascoteVivo } from '../visual/Mascote';
import { anima, gotas, MOLA, parado, tinge } from '../visual/movimento';
import { corDoHumor } from './hoje/HeroiHoje';
import { SemMaterias } from './SemMaterias';

interface TabSimuladorProps {
  dias: string[];
  onDias: (dias: string[]) => void;
}

const Barra: React.FC<{ antes: number; depois: number; estado: string }> = ({ antes, depois, estado }) => {
  const el = useRef<HTMLElement>(null);
  const ultimo = useRef(antes);
  useLayoutEffect(() => {
    anima(el.current, [{ transform: `scaleX(${ultimo.current})` }, { transform: `scaleX(${depois})` }], {
      duration: 800,
    });
    ultimo.current = depois;
  }, [depois]);
  return (
    <div className={`barra tq-${estado}`}>
      <i className="a" style={{ '--a': antes } as React.CSSProperties} />
      <i ref={el} className="d" style={{ '--d': depois } as React.CSSProperties} />
    </div>
  );
};

const Intervalo: React.FC<{ inicio: string; fim: string; onEscolher: (d: string[]) => void; onFechar: () => void }> = ({
  inicio,
  fim,
  onEscolher,
  onFechar,
}) => {
  const [de, setDe] = useState(inicio);
  const [ate, setAte] = useState(inicio);
  const ultimo = ate < de ? de : ate;
  return (
    <Gaveta titulo="Escolher datas" onFechar={onFechar}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const dias: string[] = [];
          for (let d = de; d <= ultimo; d = addDaysIso(d, 1)) dias.push(d);
          onEscolher(dias);
        }}
      >
        <div className="duas">
          <label className="campo">
            Do dia
            <input type="date" required min={inicio} max={fim} value={de} onChange={(e) => setDe(e.target.value)} />
          </label>
          <label className="campo">
            Até
            <input type="date" required min={de || inicio} max={fim} value={ultimo} onChange={(e) => setAte(e.target.value)} />
          </label>
        </div>
        <button type="submit" className="cheio inteiro" style={{ marginTop: 18 }} disabled={!de || !ultimo}>
          Simular
        </button>
      </form>
    </Gaveta>
  );
};

/** Uma cópia pequena do mascote pula de botão em botão e mergulha no fim. */
function salta(dias: Array<Element | null>, bicho: Element | null) {
  const pontos = dias
    .filter((d) => d !== null)
    .map((d) => [d, d.getBoundingClientRect()] as const)
    .filter(([, r]) => r.left >= 0 && r.right <= innerWidth);
  if (parado() || !bicho || pontos.length < 2) return;
  const c = bicho.cloneNode(true) as HTMLElement;
  c.className = 'bicho saltador';
  document.body.append(c);
  const T = 1500;
  const n = pontos.length;
  const quadros: Keyframe[] = [];
  pontos.forEach(([d, r], i) => {
    const x = r.x + r.width / 2;
    const antes = pontos[i - 1]?.[1];
    if (antes) quadros.push({ transform: `translate(${(x + antes.x + antes.width / 2) / 2}px,${Math.min(r.y, antes.y) - 46}px) rotate(8deg)`, offset: (i - 0.5) / n, easing: 'cubic-bezier(.5,0,.9,.6)' });
    quadros.push({ transform: `translate(${x}px,${r.y + 6}px) scale(1.1,.86)`, offset: i / n, easing: 'cubic-bezier(.1,.5,.5,1)' });
    anima(d, [{ transform: 'none' }, { transform: 'translateY(6px)', offset: 0.3 }, { transform: 'none' }], { duration: 320, delay: (T * i) / n, fill: 'none' });
  });
  const fim = pontos[n - 1][1];
  const fx = fim.x + fim.width / 2;
  quadros.push({ transform: `translate(${fx}px,${fim.y - 40}px) scale(.9)`, opacity: 1, offset: (n - 0.5) / n }, { transform: `translate(${fx}px,${fim.y - 6}px) scale(0)`, opacity: 0, offset: 1 });
  c.animate(quadros, { duration: T }).onfinish = () => {
    c.remove();
    gotas(fx, fim.y, 8, 60);
  };
}

export const TabSimulador: React.FC<TabSimuladorProps> = ({ dias, onDias }) => {
  const { store, marcarVarias, ir, planejarProxima } = useApp();
  const { todayStr: hoje, semestreConfig: semestre, materias, faltas, eventos } = store;
  const [escolhendo, setEscolhendo] = useState(false);
  const [conferindo, setConferindo] = useState(false);
  const heroi = useRef<HTMLElement>(null);
  const bicho = useRef<Bicho>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const motivo = useRef<HTMLParagraphElement>(null);

  const inicio = hoje < semestre.dataInicio ? semestre.dataInicio : addDaysIso(hoje, 1);
  const acabou = inicio > semestre.dataFim;
  const faixa = useMemo(
    () =>
      faixaDeDias(inicio, 14).map((data) => ({
        data,
        temAula: aulasDoDia(materias, semestre, data).length > 0,
        feriado: semestre.feriados.some((f) => f.data === data),
      })),
    [inicio, materias, semestre]
  );
  const efeitos = useMemo(
    () =>
      simularDias({ dias, materias, faltas, semestre, hoje })
        .map((e) => ({ ...e, a: situacao(e.antes), d: situacao(e.depois) }))
        .sort((x, y) => x.d.fracao - y.d.fracao),
    [dias, faltas, hoje, materias, semestre]
  );
  const provas = eventos.filter((e) => dias.includes(e.data) && e.tipo !== 'sem_aula');
  const v = veredito(dias, efeitos, provas);
  const passam = efeitos.filter((e) => e.d.estado === 'passou');
  const marcar = () => {
    setConferindo(false);
    bicho.current?.reage();
    void marcarVarias(
      efeitos.flatMap((e) => e.datas.map((d) => ({ materiaId: e.antes.materia.id, ...d })))
    ).then(() => onDias([]));
  };
  const total = efeitos.reduce((n, e) => n + e.datas.length, 0);

  useLayoutEffect(() => {
    tinge(heroi.current, corDoHumor(v.humor));
    anima(
      titulo.current,
      [
        { opacity: 0, filter: 'blur(12px)', transform: 'translateY(22px) scale(.86)' },
        { opacity: 1, filter: 'blur(0)', transform: 'none' },
      ],
      { duration: 520, easing: MOLA }
    );
    anima(motivo.current, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], {
      duration: 420,
      delay: 90,
    });
    if (v.titulo !== 'Quando?') bicho.current?.reage();
  }, [v.humor, v.titulo]);

  // Emenda que cabe: ele salta de um dia ao outro, uma vez por simulação.
  const saltou = useRef('');
  useEffect(() => {
    const chave = dias.join();
    if (!ponte || v.titulo !== 'Pode' || !dias.includes(ponte) || saltou.current === chave || quaisCenas() !== 'todas') return;
    saltou.current = chave;
    const i = faixa.findIndex((f) => f.data === ponte);
    const livre = (k: number) => faixa[k] && (dias.includes(faixa[k].data) || !faixa[k].temAula);
    let a = i;
    let b = i;
    while (livre(a - 1)) a -= 1;
    while (livre(b + 1)) b += 1;
    salta(faixa.slice(a, b + 1).map((f) => document.querySelector(`.faixa [data-d="${f.data}"]`)), document.querySelector('.bicho.sim'));
  });

  // Tocar marca um dia; arrastar marca vários.
  const arrasto = useRef<{ liga: boolean; ultimo: string; dias: Set<string>; moveu: boolean } | null>(null);
  const alterna = (d: string) => onDias(dias.includes(d) ? dias.filter((x) => x !== d) : [...dias, d].sort());
  const moveu = (x: number, y: number) => {
    const g = arrasto.current;
    const d = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-d]')?.dataset.d;
    if (!g || !d || d === g.ultimo) return;
    for (const k of [g.ultimo, d]) {
      if (g.liga) g.dias.add(k);
      else g.dias.delete(k);
    }
    g.ultimo = d;
    g.moveu = true;
    onDias([...g.dias].sort());
  };

  const letivos = faixa.filter((f) => f.temAula).map((f) => f.data);
  const amanha = faixa[0]?.data;
  const sexta = letivos.find((d) => getDiaSemanaFromIso(d) === 5);
  const ponte = emenda(faixa.map((f) => f.data), semestre.feriados);
  const atalhos: Array<[string, string | null | undefined]> = [
    [hoje < semestre.dataInicio ? 'Primeiro dia' : 'Amanhã', amanha],
    ['Sexta', sexta === amanha ? null : sexta],
    ['Emendar o feriado', ponte],
  ];
  const fora = dias.filter((d) => !faixa.some((f) => f.data === d));

  return (
    <>
      <header className="heroi simples" ref={heroi}>
        <div className="saldo" aria-live="polite">
          <h1 ref={titulo} className={v.titulo === 'Pode' ? '' : 'palavra'}>
            {acabou ? 'Acabou' : v.titulo}
          </h1>
          <p ref={motivo}>{acabou ? `As aulas de ${semestre.id} foram até ${dataCurta(semestre.dataFim).split(', ').pop()}.` : v.motivo}</p>
        </div>
        <MascoteVivo className="sim" humor={v.humor} ref={bicho} />
      </header>
      <div className="folha">
        {materias.length === 0 || acabou ? (
          <div>
            {materias.length === 0 ? (
              <SemMaterias />
            ) : (
              <div className="bloco">
                <h2>Não há mais aula para simular</h2>
                <p style={{ margin: '6px 0 18px' }}>
                  O simulador volta quando o próximo semestre abrir no app. Por enquanto, dá para montar a próxima grade ou
                  acertar uma falta que ficou para trás.
                </p>
                <button type="button" className="cheio inteiro" onClick={planejarProxima}>
                  Montar a grade de {store.plano.para}
                </button>
                <button type="button" className="contorno inteiro" style={{ marginTop: 10 }} onClick={() => ir('materias')}>
                  Acertar uma falta
                </button>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div
              className="faixa"
              role="group"
              aria-label="Dias para simular"
              onPointerDown={(e) => {
                const d = (e.target as HTMLElement).closest<HTMLElement>('[data-d]')?.dataset.d;
                if (d) arrasto.current = { liga: !dias.includes(d), ultimo: d, dias: new Set(dias), moveu: false };
              }}
              onPointerMove={(e) => arrasto.current && moveu(e.clientX, e.clientY)}
              onPointerCancel={() => (arrasto.current = null)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && e.buttons === 0 && (arrasto.current = null)}
            >
              {faixa.map((f) => (
                <button
                  key={f.data}
                  type="button"
                  data-d={f.data}
                  className={f.temAula ? '' : 'nada'}
                  aria-pressed={dias.includes(f.data)}
                  aria-label={`${maiuscula(dataCurta(f.data))}${f.feriado ? ', feriado' : f.temAula ? '' : ', sem aula'}`}
                  onClick={() => {
                    const arrastou = arrasto.current?.moveu;
                    arrasto.current = null;
                    if (!arrastou) alterna(f.data);
                  }}
                >
                  <small>{diaCurto(f.data)}</small>
                  {numeroDoDia(f.data)}
                </button>
              ))}
            </div>
            <div className="chips">
              {atalhos.map(
                ([nome, d]) =>
                  d && (
                    <button key={nome} type="button" onClick={() => onDias([d])}>
                      {nome}
                    </button>
                  )
              )}
              <button type="button" onClick={() => setEscolhendo(true)}>
                Outras datas
              </button>
              {dias.length > 0 && (
                <button type="button" onClick={() => onDias([])}>
                  Limpar
                </button>
              )}
            </div>
            {fora.length > 0 && (
              <p className="apoio" style={{ marginTop: 12 }}>
                {dias.length === 1
                  ? maiuscula(dataCurta(dias[0]))
                  : `${dias.length} dias, de ${dataCurta(dias[0])} a ${dataCurta(dias[dias.length - 1])}`}
              </p>
            )}
          </div>
        )}
        {materias.length > 0 && !acabou && (
          <div>
            {efeitos.length > 0 || provas.length > 0 ? (
              <>
                <div className="bloco">
                  <h2>O que muda</h2>
                  {efeitos.map((e) => (
                    <div key={e.antes.materia.id} className="antes">
                      <div>
                        <span>{e.antes.materia.nome}</span>
                        <span className={`num ${e.d.estado}`} style={{ whiteSpace: 'nowrap', flex: 'none' }}>
                          {e.a.texto} <span aria-hidden="true">→</span>
                          <span className="so"> passa para </span> {e.d.texto}
                        </span>
                      </div>
                      <Barra antes={e.a.fracao} depois={e.d.fracao} estado={e.d.estado} />
                    </div>
                  ))}
                  {provas.map((e) => (
                    <div key={e.id} className="linha">
                      <span>
                        {tituloDoEvento(e)}
                        <span className="apoio">{maiuscula(dataCurta(e.data))}</span>
                      </span>
                    </div>
                  ))}
                </div>
                {total > 0 && (
                  <>
                    <p className="apoio" style={{ margin: '14px 0' }}>
                      Falta marcada já sai do saldo. Se mudar de ideia, é só desfazer.
                    </p>
                    <button
                      type="button"
                      className="cheio inteiro"
                      onClick={() => (passam.length > 0 ? setConferindo(true) : marcar())}
                    >
                      {total === 1 ? 'Marcar essa falta' : `Marcar essas ${total} faltas`}
                    </button>
                  </>
                )}
              </>
            ) : (
              <div className="bloco">
                <p className="apoio">
                  {dias.length > 0
                    ? 'Escolha um dia com aula para ver o efeito no saldo.'
                    : 'O antes e o depois de cada matéria aparecem aqui.'}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
      {conferindo && (
        <Gaveta titulo="Isso passa do limite" onFechar={() => setConferindo(false)}>
          <ul className="consequencias">
            {passam.map((e) => (
              <li key={e.antes.materia.id}>
                {e.antes.materia.nome}: {numeroPt(e.depois.excedidoPor)}h acima do limite
              </li>
            ))}
          </ul>
          <p style={{ marginBottom: 18 }}>Passar do limite pode reprovar por falta. Fale antes com o professor ou a secretaria.</p>
          <div className="pares">
            <button type="button" className="cheio" onClick={() => setConferindo(false)}>
              Rever os dias
            </button>
            <button type="button" className="contorno" onClick={marcar}>
              Marcar mesmo assim
            </button>
          </div>
        </Gaveta>
      )}
      {escolhendo && (
        <Intervalo
          inicio={inicio}
          fim={semestre.dataFim}
          onFechar={() => setEscolhendo(false)}
          onEscolher={(d) => {
            setEscolhendo(false);
            onDias(d);
          }}
        />
      )}
    </>
  );
};
