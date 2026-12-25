import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { CloudUpload } from 'lucide-react';
import { BottomDock, TabKey } from './components/BottomDock';
import { CumpliceIcon, CumpliceMood } from './components/CumpliceIcon';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TabHoje } from './components/TabHoje';
import { TopBar } from './components/TopBar';
import { useFalteiStore } from './hooks/useFalteiStore';
import { logoutUser } from './lib/nuvem';
import {
  calculateMateriaStats,
  getDiaSemanaFromIso,
  getWeekDatesIso,
} from './utils/attendance';
import { diaSemAula } from './utils/semestre';
import { getSystemPrefersDark, resolveEffectiveTheme } from './utils/theme';

// Só a aba Hoje vem no pacote inicial; as demais telas baixam sob demanda.
const AuthScreen = React.lazy(() =>
  import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen }))
);
const MateriaDrawer = React.lazy(() =>
  import('./components/MateriaDrawer').then((m) => ({ default: m.MateriaDrawer }))
);
const TabCalendario = React.lazy(() =>
  import('./components/TabCalendario').then((m) => ({ default: m.TabCalendario }))
);
const TabGrade = React.lazy(() =>
  import('./components/TabGrade').then((m) => ({ default: m.TabGrade }))
);
const TabMaterias = React.lazy(() =>
  import('./components/TabMaterias').then((m) => ({ default: m.TabMaterias }))
);
const TabSimulador = React.lazy(() =>
  import('./components/TabSimulador').then((m) => ({ default: m.TabSimulador }))
);
const ConfigModal = React.lazy(() => import('./components/ConfigModal'));
const FalteiWrappedModal = React.lazy(() => import('./components/FalteiWrappedModal'));

function TelaCarregando() {
  return (
    <div className="min-h-screen bg-[#E6E9F0] dark:bg-[#060B26] flex items-center justify-center p-6">
      <div className="text-center space-y-3">
        <CumpliceIcon mood="seguro" size={56} className="mx-auto" />
        <p className="text-2xl font-black tracking-tight text-[#0E1A59] dark:text-[#F8FAFC]">
          Faltei<span className="text-[#EC1580]">.</span>
        </p>
        <p className="text-xs font-semibold text-[#475569] dark:text-[#A5B4FC]">
          Carregando sua grade...
        </p>
      </div>
    </div>
  );
}

function FalteiAppShell() {
  const store = useFalteiStore();
  const [activeTab, setActiveTab] = useState<TabKey>('hoje');
  const [drawerMateriaId, setDrawerMateriaId] = useState<string | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const [migratingPreview, setMigratingPreview] = useState(false);
  const [requestedCalDate, setRequestedCalDate] = useState<{
    iso: string;
    nonce: number;
  } | null>(null);
  const [requestedCalView, setRequestedCalView] = useState<{
    mode: 'month' | 'weekly' | 'agenda';
    nonce: number;
  } | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [activeTab]);

  // Deep-linking via notification click (?tab=..., ?materiaId=... or SW postMessage)
  useEffect(() => {
    const validTabs: TabKey[] = ['hoje', 'calendario', 'materias', 'simulador', 'grade'];
    const params = new URLSearchParams(window.location.search);
    const paramTab = params.get('tab') as TabKey | null;
    const paramMateriaId = params.get('materiaId');
    if (paramTab && validTabs.includes(paramTab)) {
      setActiveTab(paramTab);
    }
    if (paramMateriaId) {
      setDrawerMateriaId(paramMateriaId);
    }

    if (!('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      const msg = event.data as { type?: string; tab?: string; materiaId?: string } | undefined;
      if (msg?.type === 'FALTEI_NAVIGATE') {
        if (msg.tab && validTabs.includes(msg.tab as TabKey)) {
          setActiveTab(msg.tab as TabKey);
        }
        if (msg.materiaId) {
          setDrawerMateriaId(msg.materiaId);
        }
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, []);

  const statsList = useMemo(
    () =>
      store.materias.map((m) =>
        calculateMateriaStats(m, store.faltas, store.semestreConfig, store.todayStr)
      ),
    [store.faltas, store.materias, store.semestreConfig, store.todayStr]
  );

  const drawerStats = useMemo(
    () => statsList.find((s) => s.materia.id === drawerMateriaId) || null,
    [drawerMateriaId, statsList]
  );

  const hasUnrecordedToday = useMemo(() => {
    const dow = getDiaSemanaFromIso(store.todayStr);
    if (diaSemAula(store.todayStr, store.semestreConfig)) {
      return false;
    }
    const todayClasses = store.materias.filter((m) =>
      m.horarios.some((h) => h.diaSemana === dow)
    );
    if (todayClasses.length === 0) return false;
    return todayClasses.some(
      (m) => !store.faltas.some((f) => f.materiaId === m.id && f.data === store.todayStr)
    );
  }, [store.faltas, store.materias, store.semestreConfig, store.todayStr]);

  const criticalCount = useMemo(
    () => statsList.filter((s) => s.zonaCriticaTerracota).length,
    [statsList]
  );

  const globalMood: CumpliceMood = useMemo(() => {
    if (statsList.some((s) => s.status === 'ESTOURADO' || s.status === 'CRÍTICO')) {
      return 'critico';
    }
    if (statsList.some((s) => s.status === 'ATENÇÃO')) {
      return 'atencao';
    }
    const weekSet = new Set(getWeekDatesIso(store.todayStr));
    if (store.faltas.some((f) => f.tipo === 'programada' && weekSet.has(f.data))) {
      return 'programado';
    }
    const dow = getDiaSemanaFromIso(store.todayStr);
    const hasTodayClass =
      !diaSemAula(store.todayStr, store.semestreConfig) &&
      store.materias.some((m) => m.horarios.some((h) => h.diaSemana === dow));
    if (store.materias.length > 0 && !hasTodayClass) {
      return 'sem_aula';
    }
    return 'seguro';
  }, [statsList, store.faltas, store.materias, store.semestreConfig, store.todayStr]);

  const handleToggleTheme = () => {
    const effective = resolveEffectiveTheme(store.themeMode, getSystemPrefersDark());
    void store.setThemeMode(effective === 'dark' ? 'light' : 'dark');
  };

  if (!store.authReady && store.previewMode) {
    return <TelaCarregando />;
  }

  if (!store.firebaseUser && !store.previewMode && !store.copiaVisivel) {
    return (
      <Suspense fallback={<TelaCarregando />}>
        <AuthScreen
          themeMode={store.themeMode}
          onToggleTheme={handleToggleTheme}
          onEnterPreview={store.enterPreviewMode}
        />
      </Suspense>
    );
  }

  const resolvedDisplayName =
    store.userProfile?.displayName ||
    store.firebaseUser?.displayName ||
    store.firebaseUser?.email?.split('@')[0] ||
    'Estudante';

  const isPreview = !store.firebaseUser && store.previewMode;

  const handleTopAuthAction = async () => {
    if (isPreview) {
      store.exitPreviewMode();
      return;
    }
    await logoutUser();
  };

  const handleOpenCalendarioDate = (isoDate: string) => {
    setRequestedCalDate({ iso: isoDate, nonce: Date.now() });
    setActiveTab('calendario');
  };

  const handleOpenGradeSemanal = () => {
    setRequestedCalView({ mode: 'weekly', nonce: Date.now() });
    setActiveTab('calendario');
  };

  const handleOpenAgenda = () => {
    setRequestedCalView({ mode: 'agenda', nonce: Date.now() });
    setActiveTab('calendario');
  };

  const handleQuickMigratePreview = async () => {
    setMigratingPreview(true);
    try {
      await store.importPreviewDataToCloud();
    } finally {
      setMigratingPreview(false);
    }
  };

  return (
    <div
      // Só leitura até a conta abrir: um toque antes disso não teria onde ser salvo.
      inert={!store.authReady}
      className="min-h-screen bg-[#E6E9F0] dark:bg-[#060B26] text-[#0E1A59] dark:text-[#F8FAFC] transition-colors"
    >
      <OfflineIndicator />

      <TopBar
        displayName={resolvedDisplayName}
        isPreviewMode={isPreview}
        mood={globalMood}
        themeMode={store.themeMode}
        onToggleTheme={handleToggleTheme}
        onOpenConfig={() => setConfigOpen(true)}
        onAuthAction={handleTopAuthAction}
      />

      {!store.authReady && (
        <p role="status" className="pt-3 text-center text-xs font-bold text-[#475569] dark:text-[#A5B4FC]">
          Abrindo sua conta…
        </p>
      )}

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-4">
        {!isPreview && store.hasLocalPreviewToMigrate && (
          <section className="bento-card p-4 bg-[#FCE7F3]/50 dark:bg-[#EC1580]/15 border-[#EC1580]/40 dark:border-[#EC1580]/60 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <CloudUpload className="w-4 h-4 text-[#EC1580] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs font-bold text-[#0E1A59] dark:text-[#F8FAFC]">
                Você tem disciplinas, faltas ou eventos salvos no preview local deste dispositivo.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={migratingPreview}
                onClick={handleQuickMigratePreview}
                className="min-h-[36px] px-3 rounded-xl bg-[#EC1580] text-white text-xs font-extrabold hover:bg-[#d11170] disabled:opacity-60 whitespace-nowrap"
              >
                {migratingPreview ? 'Sincronizando...' : 'Importar para minha conta'}
              </button>
              <button
                type="button"
                onClick={store.dismissLocalMigrationBanner}
                className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-[#142263] border border-[#CBD5E1] dark:border-[#24368A] text-xs font-bold text-[#475569] dark:text-[#A5B4FC] hover:text-[#0E1A59] dark:hover:text-[#F8FAFC]"
              >
                Ignorar
              </button>
            </div>
          </section>
        )}

        {store.loadingData ? (
          <div className="bento-card p-8 text-center text-xs font-semibold text-[#475569] dark:text-[#A5B4FC]">
            Sincronizando disciplinas e registros...
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="bento-card p-8 text-center text-xs font-semibold text-[#475569] dark:text-[#A5B4FC]">
                Carregando...
              </div>
            }
          >
            {activeTab === 'hoje' && (
              <TabHoje
                todayStr={store.todayStr}
                semestreConfig={store.semestreConfig}
                catalogo={store.catalogo}
                materias={store.materias}
                statsList={statsList}
                faltas={store.faltas}
                eventos={store.eventos}
                comunidadeMap={store.comunidadeMap}
                semAulaConsensoMap={store.semAulaConsensoMap}
                avisosColetivos={store.avisosColetivos}
                currentUserUid={store.firebaseUser?.uid || 'local_preview'}
                userDisplayName={resolvedDisplayName}
                isAdmin={store.isAdmin}
                heroMood={globalMood}
                notificationPrefs={store.notificationPrefs}
                onActivateNotifications={() => store.updateNotificationPrefs({ ativo: true })}
                onRecordFalta={store.recordFalta}
                onDeleteFalta={store.deleteFalta}
                onImportPeriodo={store.importPeriodo}
                onPublishAviso={store.publishAvisoColetivo}
                onConfirmAviso={store.confirmAvisoColetivo}
                onDeleteAviso={store.deleteAvisoColetivo}
                onOpenCalendario={() => {
                  setRequestedCalView({ mode: 'month', nonce: Date.now() });
                  setActiveTab('calendario');
                }}
                onOpenGradeSemanal={handleOpenGradeSemanal}
                onOpenAgenda={handleOpenAgenda}
                onOpenCalendarioDate={handleOpenCalendarioDate}
                onOpenSimulador={() => setActiveTab('simulador')}
                onOpenGrade={() => setActiveTab('grade')}
                onOpenConfig={() => setConfigOpen(true)}
              />
            )}

            {activeTab === 'calendario' && (
              <TabCalendario
                todayStr={store.todayStr}
                semestreConfig={store.semestreConfig}
                materias={store.materias}
                faltas={store.faltas}
                eventos={store.eventos}
                comunidadeMap={store.comunidadeMap}
                semAulaConsensoMap={store.semAulaConsensoMap}
                avisosColetivos={store.avisosColetivos}
                requestedDate={requestedCalDate}
                requestedView={requestedCalView}
                currentUserUid={store.firebaseUser?.uid || 'local_preview'}
                isAdmin={store.isAdmin}
                onAddEvento={store.addEvento}
                onDeleteEvento={store.deleteEvento}
                onPublishAviso={store.publishAvisoColetivo}
                onConfirmAviso={store.confirmAvisoColetivo}
                onDeleteAviso={store.deleteAvisoColetivo}
                onRecordFalta={store.recordFalta}
                onDeleteFalta={store.deleteFalta}
                onOpenGrade={() => setActiveTab('grade')}
              />
            )}

            {activeTab === 'materias' && (
              <TabMaterias
                statsList={statsList}
                comunidadeMap={store.comunidadeMap}
                onSelectMateria={(id) => setDrawerMateriaId(id)}
                onOpenGrade={() => setActiveTab('grade')}
                onOpenWrapped={() => setWrappedOpen(true)}
              />
            )}

            {activeTab === 'simulador' && (
              <TabSimulador
                todayStr={store.todayStr}
                semestreConfig={store.semestreConfig}
                materias={store.materias}
                faltas={store.faltas}
                onBulkProgramFaltas={store.bulkProgramFaltas}
                onOpenGrade={() => setActiveTab('grade')}
              />
            )}

            {activeTab === 'grade' && (
              <TabGrade
                todayStr={store.todayStr}
                isAdmin={store.isAdmin}
                isPreviewMode={isPreview}
                userProfile={store.userProfile}
                semestreConfig={store.semestreConfig}
                catalogo={store.catalogo}
                materias={store.materias}
                comunidadeMap={store.comunidadeMap}
                onImportPeriodo={store.importPeriodo}
                onAddMateria={store.addMateria}
                onDeleteMateria={store.deleteMateria}
                onSelectMateria={(id) => setDrawerMateriaId(id)}
                onOpenConfig={() => setConfigOpen(true)}
                onOpenGradeSemanal={handleOpenGradeSemanal}
                onUpdateSemestreConfig={store.updateSemestreConfig}
                onPublishCatalogUpdate={store.publishCatalogUpdate}
              />
            )}
          </Suspense>
        )}
      </main>

      <BottomDock
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        hasUnrecordedToday={hasUnrecordedToday}
        criticalCount={criticalCount}
      />

      <Suspense fallback={null}>
        {drawerStats && (
          <MateriaDrawer
            stats={drawerStats}
            faltas={store.faltas}
            comunidadeMap={store.comunidadeMap}
            semestreConfig={store.semestreConfig}
            todayStr={store.todayStr}
            onClose={() => setDrawerMateriaId(null)}
            onUpdateFaltaTipo={store.updateFaltaTipo}
            onDeleteFalta={store.deleteFalta}
            onRecordFalta={store.recordFalta}
            onUpdateMateria={store.updateMateria}
            onDeleteMateria={store.deleteMateria}
          />
        )}

        {configOpen && (
          <ConfigModal
            open={configOpen}
            onClose={() => setConfigOpen(false)}
            userProfile={store.userProfile}
            isPreviewMode={isPreview}
            isAdmin={store.isAdmin}
            semestreConfig={store.semestreConfig}
            materias={store.materias}
            materiasAnteriores={store.materiasAnteriores}
            tudo={store.tudo}
            todayStr={store.todayStr}
            themeMode={store.themeMode}
            onChangeTheme={store.setThemeMode}
            notificationPrefs={store.notificationPrefs}
            hasLocalPreviewToMigrate={store.hasLocalPreviewToMigrate}
            onSavePreferences={store.updateUserPreferences}
            onUpdateNotificationPrefs={store.updateNotificationPrefs}
            onTestNotification={store.testCumpliceNotification}
            onImportBackupJson={store.importBackupJson}
            onApplyPercentualAll={store.applyDefaultPercentualAll}
            onImportPreviewToCloud={store.importPreviewDataToCloud}
            onDismissMigrationBanner={store.dismissLocalMigrationBanner}
            onAuthAction={handleTopAuthAction}
            onOpenGrade={() => setActiveTab('grade')}
          />
        )}

        {wrappedOpen && (
          <FalteiWrappedModal
            open={wrappedOpen}
            onClose={() => setWrappedOpen(false)}
            displayName={resolvedDisplayName}
            semestreConfig={store.semestreConfig}
            statsList={statsList}
            faltas={store.faltas}
          />
        )}
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FalteiAppShell />
    </ErrorBoundary>
  );
}
