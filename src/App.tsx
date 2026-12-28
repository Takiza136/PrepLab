import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Download,
  SlidersHorizontal,
  Table2,
} from 'lucide-react';
import { profileDataset } from '../lib/profiler.mjs';
import { runPipeline } from '../lib/preprocessor.mjs';
import type { PipelineStep } from '../lib/preprocessor.d.mts';
import type { SampleDatasetMeta } from '../lib/samples.d.mts';
import { COPY } from './i18n/copy.ts';
import { useTheme } from './hooks/useTheme.ts';
import { useLanguage } from './hooks/useLanguage.ts';
import {
  clearStoredSessions,
  deleteStoredSession,
  listStoredSessions,
  saveStoredSession,
  type StoredSessionRecord,
} from './store/historyDb.ts';
import {
  FileLoadError,
  loadExcelSheet,
  loadFileDataset,
  loadSampleDataset,
  type LoadedDataset,
} from './utils/fileLoader.ts';
import { TopBar } from './components/TopBar.tsx';
import { UploadStage } from './components/UploadStage.tsx';
import { HealthSummary } from './components/HealthSummary.tsx';
import { ColumnProfiler } from './components/ColumnProfiler.tsx';
import { XRayGrid, type XRayRowFilter } from './components/XRayGrid.tsx';
import { PipelineBuilder } from './components/PipelineBuilder.tsx';
import { ExportCenter } from './components/ExportCenter.tsx';
import { HistoryDrawer } from './components/HistoryDrawer.tsx';

type WorkspaceTab = 'profiler' | 'xray' | 'pipeline' | 'export';

const MAX_HISTORY_ROWS = 50_000;
const MAX_HISTORY_BYTES = 15 * 1024 * 1024;

function makeStepId(): string {
  return `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const t = COPY[lang];

  const [dataset, setDataset] = useState<LoadedDataset | null>(null);
  const [pipelineState, setPipelineState] = useState<{
    steps: PipelineStep[];
    undoStack: PipelineStep[][];
  }>({ steps: [], undoStack: [] });
  const pipelineSteps = pipelineState.steps;
  const undoStack = pipelineState.undoStack;
  const [viewMode, setViewMode] = useState<'cleaned' | 'raw'>('cleaned');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('profiler');
  const [tabHistory, setTabHistory] = useState<WorkspaceTab[]>([]);
  const [xrayFilterRequest, setXrayFilterRequest] = useState<{
    filter: XRayRowFilter;
    columnIndex: number | null;
    version: number;
  }>({ filter: 'all', columnIndex: null, version: 0 });
  const [isLoading, setIsLoading] = useState(false);
  const [isSwitchingSheet, setIsSwitchingSheet] = useState(false);
  const [errorCode, setErrorCode] = useState<FileLoadError['code'] | null>(null);
  const [recentSessions, setRecentSessions] = useState<StoredSessionRecord[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Load saved local sessions from IndexedDB on initial mount
  useEffect(() => {
    let active = true;
    listStoredSessions().then((list) => {
      if (active) setRecentSessions(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const rawProfile = useMemo(() => {
    if (!dataset) return null;
    return profileDataset({ columns: dataset.columns, rows: dataset.rows });
  }, [dataset]);

  const pipelineResult = useMemo(() => {
    if (!dataset || !rawProfile) return null;
    return runPipeline({ columns: dataset.columns, rows: dataset.rows }, pipelineSteps, {
      beforeProfile: rawProfile,
    });
  }, [dataset, rawProfile, pipelineSteps]);

  const activeStepCount = useMemo(
    () => pipelineSteps.filter((s) => s.enabled !== false).length,
    [pipelineSteps]
  );

  // Auto-save active dataset & pipeline steps locally to IndexedDB (debounced)
  useEffect(() => {
    if (!dataset || !rawProfile || !pipelineResult) return;
    if (rawProfile.rowCount > MAX_HISTORY_ROWS || dataset.fileSize > MAX_HISTORY_BYTES) return;
    const timer = window.setTimeout(() => {
      const record: StoredSessionRecord = {
        id: dataset.id,
        fileName: dataset.fileName,
        fileSize: dataset.fileSize,
        source: dataset.source,
        sampleId: dataset.sampleId,
        format: dataset.format,
        delimiter: dataset.delimiter,
        sheetNames: dataset.sheetNames,
        activeSheet: dataset.activeSheet,
        columns: dataset.columns,
        rows: dataset.rows,
        steps: pipelineSteps,
        rowCount: rawProfile.rowCount,
        colCount: rawProfile.colCount,
        beforeScore: rawProfile.healthScore,
        afterScore: pipelineResult.afterProfile.healthScore,
        updatedAt: Date.now(),
      };
      saveStoredSession(record)
        .then(() => listStoredSessions())
        .then((list) => setRecentSessions(list))
        .catch(() => {});
    }, 350);

    return () => window.clearTimeout(timer);
  }, [dataset, rawProfile, pipelineResult, pipelineSteps]);

  const showingCleaned = activeStepCount > 0 && viewMode === 'cleaned';
  const displayedColumns =
    showingCleaned && pipelineResult ? pipelineResult.columns : dataset?.columns || [];
  const displayedRows =
    showingCleaned && pipelineResult ? pipelineResult.rows : dataset?.rows || [];
  const displayedProfile =
    showingCleaned && pipelineResult ? pipelineResult.afterProfile : rawProfile;

  const commitSteps = (updater: (prev: PipelineStep[]) => PipelineStep[]) => {
    setPipelineState((state) => {
      const next = updater(state.steps);
      if (next === state.steps) return state;
      return {
        steps: next,
        undoStack: [...state.undoStack.slice(-29), state.steps],
      };
    });
  };

  const handleAddStep = (step: Omit<PipelineStep, 'id'>) => {
    commitSteps((prev) => [...prev, { ...step, id: makeStepId() }]);
    setViewMode('cleaned');
  };

  const handleToggleStep = (id: string) => {
    commitSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: s.enabled === false } : s))
    );
  };

  const handleRemoveStep = (id: string) => {
    commitSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    commitSteps((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleUndoPipeline = () => {
    setPipelineState((state) => {
      if (state.undoStack.length === 0) return state;
      const previous = state.undoStack[state.undoStack.length - 1];
      return {
        steps: previous,
        undoStack: state.undoStack.slice(0, -1),
      };
    });
  };

  const handleClearPipeline = () => {
    if (pipelineSteps.length === 0) return;
    commitSteps(() => []);
  };

  const resetWorkspaceForDataset = (loaded: LoadedDataset) => {
    setDataset(loaded);
    setPipelineState({ steps: [], undoStack: [] });
    setViewMode('cleaned');
    setActiveTab('profiler');
    setTabHistory([]);
    setXrayFilterRequest((prev) => ({
      filter: 'all',
      columnIndex: null,
      version: prev.version + 1,
    }));
  };

  const handleFileSelected = async (file: File) => {
    setIsLoading(true);
    setErrorCode(null);
    try {
      const loaded = await loadFileDataset(file);
      resetWorkspaceForDataset(loaded);
    } catch (err) {
      if (err instanceof FileLoadError) {
        setErrorCode(err.code);
      } else {
        setErrorCode('parseFailed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSampleSelected = (sample: SampleDatasetMeta) => {
    setErrorCode(null);
    const loaded = loadSampleDataset(sample);
    resetWorkspaceForDataset(loaded);
  };

  const handleSheetChange = async (sheetName: string) => {
    if (!dataset?.sourceFile || sheetName === dataset.activeSheet) return;
    setIsSwitchingSheet(true);
    try {
      const switched = await loadExcelSheet(dataset.sourceFile, dataset.sheetNames, sheetName);
      resetWorkspaceForDataset(switched);
    } catch {
      setErrorCode('parseFailed');
    } finally {
      setIsSwitchingSheet(false);
    }
  };

  const handleResumeSession = (record: StoredSessionRecord) => {
    setErrorCode(null);
    setDataset({
      id: record.id,
      fileName: record.fileName,
      fileSize: record.fileSize,
      source: record.source,
      sampleId: record.sampleId,
      format: record.format,
      delimiter: record.delimiter,
      sheetNames: record.sheetNames,
      activeSheet: record.activeSheet,
      columns: record.columns,
      rows: record.rows,
    });
    setPipelineState({ steps: record.steps || [], undoStack: [] });
    setViewMode('cleaned');
    setActiveTab(record.steps.length > 0 ? 'pipeline' : 'profiler');
    setTabHistory([]);
    setXrayFilterRequest((prev) => ({
      filter: 'all',
      columnIndex: null,
      version: prev.version + 1,
    }));
  };

  const handleDeleteStoredSession = async (id: string) => {
    await deleteStoredSession(id);
    const list = await listStoredSessions();
    setRecentSessions(list);
  };

  const handleClearAllSessions = async () => {
    await clearStoredSessions();
    setRecentSessions([]);
  };

  const handleReset = () => {
    setDataset(null);
    setPipelineState({ steps: [], undoStack: [] });
    setViewMode('cleaned');
    setErrorCode(null);
    setActiveTab('profiler');
    setTabHistory([]);
  };

  const handleSelectTab = (next: WorkspaceTab) => {
    if (next === activeTab) return;
    setTabHistory((prev) => {
      if (prev.length > 0 && prev[prev.length - 1] === next) {
        return prev.slice(0, -1);
      }
      return [...prev.slice(-19), activeTab];
    });
    setActiveTab(next);
  };

  const handleStepBack = () => {
    if (tabHistory.length > 0) {
      const previous = tabHistory[tabHistory.length - 1];
      setTabHistory((prev) => prev.slice(0, -1));
      setActiveTab(previous);
      return;
    }
    handleReset();
  };

  const handleInspectColumnInGrid = (colIndex: number, filter: XRayRowFilter) => {
    setXrayFilterRequest((prev) => ({
      filter,
      columnIndex: colIndex,
      version: prev.version + 1,
    }));
    handleSelectTab('xray');
  };

  const errorMessage = errorCode ? t.upload.errors[errorCode] : null;

  const tabs: Array<{
    id: WorkspaceTab;
    step: string;
    label: string;
    icon: typeof BarChart3;
    ready: boolean;
    countBadge?: number;
  }> = [
    { id: 'profiler', step: '01', label: t.nav.profiler, icon: BarChart3, ready: true },
    { id: 'xray', step: '02', label: t.nav.xrayGrid, icon: Table2, ready: true },
    {
      id: 'pipeline',
      step: '03',
      label: t.nav.pipeline,
      icon: SlidersHorizontal,
      ready: true,
      countBadge: activeStepCount > 0 ? activeStepCount : undefined,
    },
    { id: 'export', step: '04', label: t.nav.export, icon: Download, ready: true },
  ];

  const activeTabIndex = tabs.findIndex((item) => item.id === activeTab);
  const prevTabMeta = activeTabIndex > 0 ? tabs[activeTabIndex - 1] : null;
  const nextTabMeta = activeTabIndex < tabs.length - 1 ? tabs[activeTabIndex + 1] : null;

  const previousHistoryTab =
    tabHistory.length > 0 ? tabs.find((item) => item.id === tabHistory[tabHistory.length - 1]) : null;
  const backButtonLabel = previousHistoryTab
    ? `${t.actions.back}: ${previousHistoryTab.label}`
    : t.actions.backToUpload;

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar
        lang={lang}
        onLangChange={setLang}
        theme={theme}
        onToggleTheme={toggleTheme}
        hasDataset={Boolean(dataset)}
        historyCount={recentSessions.length}
        onOpenHistory={() => setHistoryOpen(true)}
        backLabel={backButtonLabel}
        onStepBack={handleStepBack}
        onResetDataset={handleReset}
        t={t}
      />

      <div className="flex-1">
        {!dataset || !displayedProfile || !rawProfile || !pipelineResult ? (
          <UploadStage
            lang={lang}
            t={t}
            isLoading={isLoading}
            errorMessage={errorMessage}
            recentSessions={recentSessions}
            onFileSelected={handleFileSelected}
            onSampleSelected={handleSampleSelected}
            onResumeSession={handleResumeSession}
            onDeleteSession={handleDeleteStoredSession}
          />
        ) : (
          <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
            <HealthSummary
              dataset={dataset}
              profile={displayedProfile}
              rawProfile={rawProfile}
              activeStepCount={activeStepCount}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              t={t}
              onSheetChange={handleSheetChange}
              isSwitchingSheet={isSwitchingSheet}
            />

            {/* Workspace Step Tabs + Prev/Next Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]">
              <nav aria-label="Workspace views" className="flex items-center gap-1 overflow-x-auto">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleSelectTab(tab.id)}
                      className={`inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors ${
                        isActive
                          ? 'border-teal-600 text-[var(--text-primary)] dark:border-teal-400'
                          : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {tab.step}
                      </span>
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tab.label}</span>
                      {tab.countBadge !== undefined && (
                        <span className="rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                          {tab.countBadge}
                        </span>
                      )}
                      {!tab.ready && (
                        <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          {t.nav.soonTag}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="hidden items-center gap-1.5 pb-1.5 sm:flex">
                {prevTabMeta && (
                  <button
                    type="button"
                    onClick={() => handleSelectTab(prevTabMeta.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    <span>{t.actions.prevStep}</span>
                  </button>
                )}
                {nextTabMeta && (
                  <button
                    type="button"
                    onClick={() => handleSelectTab(nextTabMeta.id)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
                  >
                    <span>{t.actions.nextStep}</span>
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>

            {activeTab === 'profiler' && (
              <ColumnProfiler
                columns={displayedProfile.columns}
                rowCount={displayedProfile.rowCount}
                t={t}
                onInspectColumn={handleInspectColumnInGrid}
              />
            )}

            {activeTab === 'xray' && (
              <XRayGrid
                columns={displayedColumns}
                rows={displayedRows}
                profile={displayedProfile}
                t={t}
                initialFilter={xrayFilterRequest.filter}
                initialColumnIndex={xrayFilterRequest.columnIndex}
                filterRequestVersion={xrayFilterRequest.version}
              />
            )}

            {activeTab === 'pipeline' && (
              <PipelineBuilder
                steps={pipelineSteps}
                result={pipelineResult}
                canUndo={undoStack.length > 0}
                t={t}
                onAddStep={handleAddStep}
                onToggleStep={handleToggleStep}
                onRemoveStep={handleRemoveStep}
                onMoveStep={handleMoveStep}
                onUndo={handleUndoPipeline}
                onClearAll={handleClearPipeline}
                onPreviewXRay={() => {
                  setViewMode('cleaned');
                  handleSelectTab('xray');
                }}
              />
            )}

            {activeTab === 'export' && (
              <ExportCenter
                fileName={dataset.fileName}
                sourceDelimiter={dataset.delimiter}
                steps={pipelineSteps}
                result={pipelineResult}
                lang={lang}
                t={t}
              />
            )}
          </main>
        )}
      </div>

      <HistoryDrawer
        open={historyOpen}
        sessions={recentSessions}
        activeSessionId={dataset?.id || null}
        t={t}
        onClose={() => setHistoryOpen(false)}
        onResume={handleResumeSession}
        onDelete={handleDeleteStoredSession}
        onClearAll={handleClearAllSessions}
      />

      <footer className="border-t border-[var(--border-subtle)] py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-[var(--text-muted)] sm:px-6">
          <span>{t.footer.localNote}</span>
          <span className="font-mono text-[11px]">{t.footer.prNote}</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
