import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Contexto, Navegacao, ProvedorApp } from './contexto';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DetalheMateria, PaginaMateria } from './components/materia/PaginaMateria';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TabHoje } from './components/TabHoje';
import { useTela } from './hooks/useAgora';
import { useFalteiStore } from './hooks/useFalteiStore';
import { usePWAInstall } from './hooks/usePWAInstall';
import { pedeInstalacao } from './utils/instalacao';
import { aoPedirCena, Cena, pedirCena, semestreNovo } from './utils/cenas';
import { momentoDoSemestre } from './utils/semestre';
import { jaViuApresentacao } from './utils/apresentacao';
import { calculateMateriaStats } from './utils/attendance';
import { porUrgencia, situacao } from './utils/situacao';
import { avisar, Avisos, desfazerUltimo } from './visual/Aviso';
import { Gaveta } from './visual/Janela';
import { Mascote } from './visual/Mascote';
import { ABAS, Menu, TabKey } from './visual/Menu';
import { cascata, escolherAnimacoes, parado, precisaPerguntar } from './visual/movimento';

// Só a aba Hoje vem no pacote inicial; o resto baixa quando é aberto.
const PortaInstalacao = React.lazy(() => import('./components/PortaInstalacao'));
const AuthScreen = React.lazy(() => import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen })));
const TabCalendario = React.lazy(() => import('./components/TabCalendario').then((m) => ({ default: m.TabCalendario })));
const TabGrade = React.lazy(() => import('./components/TabGrade').then((m) => ({ default: m.TabGrade })));
const TabMaterias = React.lazy(() => import('./components/TabMaterias').then((m) => ({ default: m.TabMaterias })));
const TabSimulador = React.lazy(() => import('./components/TabSimulador').then((m) => ({ default: m.TabSimulador })));
const Ajustes = React.lazy(() => import('./components/Ajustes'));
const Apresentacao = React.lazy(() => import('./components/Apresentacao'));
// A cena é um extra: se o arquivo não vier, o app segue sem ela.
const CenaCurta = React.lazy<React.FC<{ cena: Cena; onFim: () => void }>>(() =>
  import('./components/cenas/CenaCurta').catch(() => ({
    default: ({ onFim }) => {
      useEffect(onFim, [onFim]);
      return null;
    },
  }))
);
const DiaGaveta = React.lazy(() => import('./components/calendario/DiaGaveta').then((m) => ({ default: m.DiaGaveta })));
const NovaProva = React.lazy(() => import('./components/calendario/NovaProva').then((m) => ({ default: m.NovaProva })));
const EditarGrade = React.lazy(() => import('./components/grade/EditarGrade'));
const FalteiWrappedModal = React.lazy(() => import('./components/FalteiWrappedModal'));

const ehAba = (v: string | null | undefined): v is TabKey => ABAS.some(([k]) => k === v);

const Carregando: React.FC<{ texto: string }> = ({ texto }) => (
  <div className="carrega" role="status">
    <Mascote humor="folga" />
    <p>{texto}</p>
  </div>
);

/** Entrada de cada aba: os itens chegam em sequência. */
const Tela: React.FC<{ lado: number; children: React.ReactNode }> = ({ lado, children }) => {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => cascata(el.current), []);
  return (
    <div className="tela" ref={el} style={{ '--lado': lado } as React.CSSProperties}>
      {children}
    </div>
  );
};

type Janelas = 'ajustes' | 'grade' | 'retrospectiva' | 'apresentacao' | 'perguntar' | null;

function AppAberto({ store }: { store: Contexto['store'] }) {
  const [aba, setAba] = useState<TabKey>('hoje');
  const [lado, setLado] = useState(0);
  const [pagina, setPagina] = useState<string | null>(null);
  const [planejando, setPlanejando] = useState(false);
  const [painel, setPainel] = useState<string | null>(null);
  const [dia, setDia] = useState<string | null>(null);
  const [prova, setProva] = useState<string | null>(null);
  const [diasSimulados, setDiasSimulados] = useState<string[]>([]);
  const [janela, setJanela] = useState<Janelas>(() => {
    if (precisaPerguntar()) return 'perguntar';
    return jaViuApresentacao() ? null : 'apresentacao';
  });
  const [cena, setCena] = useState<Cena | null>(null);
  const fimDaCena = useCallback(() => setCena(null), []);
  const largo = useTela('(min-width: 1200px)');
  const { materias, faltas, semestreConfig, todayStr } = store;

  const navegacao = useMemo<Navegacao>(() => {
    const fecharTudo = () => {
      setPagina(null);
      setDia(null);
      setProva(null);
      setJanela(null);
    };
    const ir = (nova: TabKey) => {
      setAba((atual) => {
        const n = (k: TabKey) => ABAS.findIndex(([x]) => x === k);
        setLado(Math.sign(n(nova) - n(atual)));
        return nova;
      });
      fecharTudo();
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    return {
      ir,
      abrirMateria: (id, origem) => {
        if (window.matchMedia('(min-width: 1200px)').matches) {
          fecharTudo();
          setPainel(id);
          requestAnimationFrame(() => {
            const p = document.querySelector<HTMLElement>('.lado');
            p?.scrollTo(0, 0);
            p?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
          });
          return;
        }
        if (!origem || !document.startViewTransition || parado()) return setPagina(id);
        // O cartão tocado vira a página da matéria.
        origem.style.viewTransitionName = 'pagina';
        document.startViewTransition(() => {
          origem.style.viewTransitionName = '';
          flushSync(() => setPagina(id));
        });
      },
      abrirDia: setDia,
      novaProva: (iso) => {
        setDia(null);
        setProva(iso ?? '');
      },
      simular: (dias) => {
        setDiasSimulados(dias);
        ir('simulador');
      },
      editarGrade: () => setJanela('grade'),
      planejarProxima: () => {
        setPlanejando(true);
        ir('grade');
      },
      abrirAjustes: () => setJanela('ajustes'),
    };
  }, []);

  const fecharPagina = useCallback(() => {
    const volta = () => document.querySelector<HTMLElement>(`.tela [data-materia="${pagina}"]`);
    if (!document.startViewTransition || parado() || !volta()) return setPagina(null);
    const t = document.startViewTransition(() => {
      flushSync(() => setPagina(null));
      const b = volta();
      if (b) b.style.viewTransitionName = 'pagina';
    });
    void t.finished.finally(() => {
      const b = volta();
      if (b) b.style.viewTransitionName = '';
    });
  }, [pagina]);

  // Endereço com ?tab= ou ?materiaId=, e o toque em uma notificação.
  useEffect(() => {
    const abrir = (tab?: string | null, materiaId?: string | null) => {
      if (ehAba(tab)) navegacao.ir(tab);
      if (materiaId) navegacao.abrirMateria(materiaId);
    };
    const p = new URLSearchParams(location.search);
    if (ehAba(p.get('tab')) && p.get('tab') !== 'hoje') setAba(p.get('tab') as TabKey);
    if (p.get('materiaId')) navegacao.abrirMateria(p.get('materiaId')!);
    if (!('serviceWorker' in navigator)) return;
    const ouvir = (e: MessageEvent) => {
      const m = e.data as { type?: string; tab?: string; materiaId?: string } | undefined;
      if (m?.type === 'FALTEI_NAVIGATE') abrir(m.tab, m.materiaId);
    };
    navigator.serviceWorker.addEventListener('message', ouvir);
    return () => navigator.serviceWorker.removeEventListener('message', ouvir);
  }, [navegacao]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|SELECT|TEXTAREA/.test(alvo.tagName)) return;
      if (e.key === 'z') desfazerUltimo();
      if (e.key === 'f' && !document.querySelector('dialog[open]'))
        document.querySelector<HTMLElement>('main .aula.aberta .cheio[data-acao]')?.click();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);

  const stats = useMemo(
    () => materias.map((m) => calculateMateriaStats(m, faltas, semestreConfig, todayStr)),
    [faltas, materias, semestreConfig, todayStr]
  );
  useEffect(() => {
    aoPedirCena(setCena);
    return () => aoPedirCena(null);
  }, []);
  // Começo e fim de semestre, uma vez cada, só para quem já usa o app.
  const abriu = store.authReady && !store.loadingData;
  useEffect(() => {
    if (!abriu) return;
    const { id } = semestreConfig;
    if (semestreNovo(id)) pedirCena({ tipo: 'novo', semestre: id }, `novo:${id}`, !parado());
    if (janela || stats.length === 0 || momentoDoSemestre(semestreConfig, todayStr) !== 'encerrado') return;
    const dentro = stats.filter((s) => situacao(s).estado !== 'passou').length;
    pedirCena({ tipo: 'fim', semestre: id, dentro, total: stats.length }, `fim:${id}`, !parado());
    // Só ao abrir: mudar uma falta depois não chama a cena.
  }, [abriu]);
  const existe = (id: string | null) => (id && materias.some((m) => m.id === id) ? id : null);
  const noPainel = existe(painel) ?? porUrgencia(stats)[0]?.materia.id ?? null;
  const focar = useCallback((id: string | null) => {
    if (id) setPainel(id);
  }, []);
  const nome =
    store.userProfile?.displayName ||
    store.firebaseUser?.displayName ||
    store.firebaseUser?.email?.split('@')[0] ||
    'Estudante';

  return (
    <ProvedorApp store={store} stats={stats} navegacao={navegacao}>
      {/* Só leitura até a conta abrir: um toque antes disso não teria onde ser salvo. */}
      <div inert={!store.authReady}>
        <OfflineIndicator />
        <button
          type="button"
          className="pular"
          onClick={() =>
            (
              document.querySelector<HTMLElement>('main .aula.aberta [data-acao]') ?? document.querySelector<HTMLElement>('main')
            )?.focus()
          }
        >
          {aba === 'hoje' ? 'Ir para a aula de agora' : 'Pular o menu'}
        </button>
        <Menu aba={aba} onIr={navegacao.ir} />
        <main tabIndex={-1}>
          {!store.authReady && (
            <p role="status" className="faixaTopo">
              Abrindo sua conta…
            </p>
          )}
          {store.firebaseUser && store.hasLocalPreviewToMigrate && <LevarParaConta store={store} />}
          {store.loadingData ? (
            <Carregando texto="Abrindo suas matérias…" />
          ) : (
            <Suspense fallback={<Carregando texto="Carregando..." />}>
              <Tela key={aba} lado={lado}>
                {aba === 'hoje' && <TabHoje onFoco={focar} />}
                {aba === 'calendario' && <TabCalendario />}
                {aba === 'materias' && <TabMaterias onRetrospectiva={() => setJanela('retrospectiva')} />}
                {aba === 'simulador' && <TabSimulador dias={diasSimulados} onDias={setDiasSimulados} />}
                {aba === 'grade' && <TabGrade planejando={planejando} onPlanejar={setPlanejando} />}
              </Tela>
            </Suspense>
          )}
        </main>
        {largo && noPainel && !(aba === 'grade' && planejando) && (
          <aside className="lado" aria-label="Matéria em foco">
            <DetalheMateria key={noPainel} id={noPainel} onFechar={() => setPainel(null)} />
          </aside>
        )}
      </div>

      {!largo && existe(pagina) && <PaginaMateria id={pagina!} onFechar={fecharPagina} />}
      <Suspense fallback={null}>
        {dia && <DiaGaveta data={dia} onFechar={() => setDia(null)} />}
        {prova !== null && <NovaProva data={prova || todayStr} onFechar={() => setProva(null)} />}
        {janela === 'grade' && <EditarGrade onFechar={() => setJanela(null)} />}
        {janela === 'ajustes' && (
          <Ajustes onFechar={() => setJanela(null)} onRever={() => setJanela('apresentacao')} />
        )}
        {janela === 'apresentacao' && <Apresentacao onFim={() => setJanela(null)} />}
        {cena && <CenaCurta cena={cena} onFim={fimDaCena} />}
        {janela === 'retrospectiva' && (
          <FalteiWrappedModal
            open
            onClose={() => setJanela(null)}
            displayName={nome}
            semestreConfig={semestreConfig}
            statsList={stats}
            faltas={faltas}
          />
        )}
      </Suspense>
      {janela === 'perguntar' && (
        <PerguntaAnimacoes onEscolher={() => setJanela(jaViuApresentacao() ? null : 'apresentacao')} />
      )}
      <Avisos />
    </ProvedorApp>
  );
}

const PerguntaAnimacoes: React.FC<{ onEscolher: () => void }> = ({ onEscolher }) => {
  const escolher = (sim: boolean) => {
    escolherAnimacoes(sim ? 'sim' : 'nao');
    onEscolher();
  };
  return (
    <Gaveta titulo="Quer ver as animações?" onFechar={() => escolher(false)}>
      <p style={{ margin: '8px 0 18px' }}>
        Seu aparelho está com as animações desligadas, então o Faltei abriu parado. Dá para mudar depois em Ajustes.
      </p>
      <div className="pares">
        <button type="button" className="cheio" onClick={() => escolher(true)}>
          Ativar animações
        </button>
        <button type="button" className="contorno" onClick={() => escolher(false)}>
          Deixar parado
        </button>
      </div>
    </Gaveta>
  );
};

const LevarParaConta: React.FC<{ store: Contexto['store'] }> = ({ store }) => {
  const [levando, setLevando] = useState(false);
  return (
    <section className="faixaTopo">
      <p>Você tem matérias e faltas de antes de entrar. Quer levar para a sua conta?</p>
      <div className="setas">
        <button type="button" className="texto" onClick={store.dismissLocalMigrationBanner}>
          Agora não
        </button>
        <button
          type="button"
          className="texto"
          disabled={levando}
          onClick={() => {
            setLevando(true);
            store
              .importPreviewDataToCloud()
              .then(() => avisar('Tudo na sua conta'))
              .catch(() => avisar('Não deu para levar. Tente de novo.'))
              .finally(() => setLevando(false));
          }}
        >
          Levar
        </button>
      </div>
    </section>
  );
};

function Faltei() {
  const store = useFalteiStore();
  const { isInstalled } = usePWAInstall();
  const [porta, setPorta] = useState(() => !isInstalled && pedeInstalacao());
  if (!store.authReady && store.previewMode) return <Carregando texto="Abrindo suas matérias…" />;
  if (!store.firebaseUser && !store.previewMode && !store.copiaVisivel) {
    return (
      <Suspense fallback={<Carregando texto="Abrindo o Faltei…" />}>
        {porta && !store.barrada ? (
          <PortaInstalacao onContinuar={() => setPorta(false)} />
        ) : (
          <AuthScreen
            barrada={store.barrada}
            onAceitar={store.aceitarTermos}
            onConferir={store.conferirConfirmacao}
            onEnterPreview={store.enterPreviewMode}
          />
        )}
      </Suspense>
    );
  }
  return <AppAberto store={store} />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <Faltei />
    </ErrorBoundary>
  );
}
