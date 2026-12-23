import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Download,
  SlidersHorizontal,
  Table2,
} from 'lucide-react';
import { profileDataset } from '../lib/profiler.mjs';
import type { SampleDatasetMeta } from '../lib/samples.d.mts';
import { COPY } from './i18n/copy.ts';
import { useTheme } from './hooks/useTheme.ts';
import { useLanguage } from './hooks/useLanguage.ts';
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

type WorkspaceTab = 'profiler' | 'xray' | 'pipeline' | 'export';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const t = COPY[lang];

  const [dataset, setDataset] = useState<LoadedDataset | null>(null);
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

  const profile = useMemo(() => {
    if (!dataset) return null;
    return profileDataset({ columns: dataset.columns, rows: dataset.rows });
  }, [dataset]);

  const handleFileSelected = async (file: File) => {
    setIsLoading(true);
    setErrorCode(null);
    try {
      const loaded = await loadFileDataset(file);
      setDataset(loaded);
      setActiveTab('profiler');
      setTabHistory([]);
      setXrayFilterRequest((prev) => ({ filter: 'all', columnIndex: null, version: prev.version + 1 }));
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
    setDataset(loaded);
    setActiveTab('profiler');
    setTabHistory([]);
  };

  const handleSheetChange = async (sheetName: string) => {
    if (!dataset?.sourceFile || sheetName === dataset.activeSheet) return;
    setIsSwitchingSheet(true);
    try {
      const switched = await loadExcelSheet(dataset.sourceFile, dataset.sheetNames, sheetName);
      setDataset(switched);
    } catch {
      setErrorCode('parseFailed');
    } finally {
      setIsSwitchingSheet(false);
    }
  };

  const handleReset = () => {
    setDataset(null);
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
  }> = [
    { id: 'profiler', step: '01', label: t.nav.profiler, icon: BarChart3, ready: true },
    { id: 'xray', step: '02', label: t.nav.xrayGrid, icon: Table2, ready: true },
    { id: 'pipeline', step: '03', label: t.nav.pipeline, icon: SlidersHorizontal, ready: false },
    { id: 'export', step: '04', label: t.nav.export, icon: Download, ready: false },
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
        backLabel={backButtonLabel}
        onStepBack={handleStepBack}
        onResetDataset={handleReset}
        t={t}
      />

      <div className="flex-1">
        {!dataset || !profile ? (
          <UploadStage
            lang={lang}
            t={t}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onFileSelected={handleFileSelected}
            onSampleSelected={handleSampleSelected}
          />
        ) : (
          <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
            <HealthSummary
              dataset={dataset}
              profile={profile}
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
                columns={profile.columns}
                rowCount={profile.rowCount}
                t={t}
                onInspectColumn={handleInspectColumnInGrid}
              />
            )}

            {activeTab === 'xray' && (
              <XRayGrid
                columns={dataset.columns}
                rows={dataset.rows}
                profile={profile}
                t={t}
                initialFilter={xrayFilterRequest.filter}
                initialColumnIndex={xrayFilterRequest.columnIndex}
                filterRequestVersion={xrayFilterRequest.version}
              />
            )}

            {activeTab === 'pipeline' && (
              <RoadmapCard
                title={t.comingSoon.pipelineTitle}
                desc={t.comingSoon.pipelineDesc}
                backLabel={t.comingSoon.backToProfiler}
                onBack={() => handleSelectTab('profiler')}
              />
            )}

            {activeTab === 'export' && (
              <RoadmapCard
                title={t.comingSoon.exportTitle}
                desc={t.comingSoon.exportDesc}
                backLabel={t.comingSoon.backToProfiler}
                onBack={() => handleSelectTab('profiler')}
              />
            )}
          </main>
        )}
      </div>

      <footer className="border-t border-[var(--border-subtle)] py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-[var(--text-muted)] sm:px-6">
          <span>{t.footer.localNote}</span>
          <span className="font-mono text-[11px]">{t.footer.prNote}</span>
        </div>
      </footer>
    </div>
  );
}

function RoadmapCard({
  title,
  desc,
  backLabel,
  onBack,
}: {
  title: string;
  desc: string;
  backLabel: string;
  onBack: () => void;
}) {
  return (
    <div className="studio-card max-w-2xl p-6">
      <h3 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{desc}</p>
      <button
        type="button"
        onClick={onBack}
        className="mt-4 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
      >
        {backLabel}
      </button>
    </div>
  );
}

export default App;
