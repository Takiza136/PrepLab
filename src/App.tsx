import { useMemo, useState } from 'react';
import { BarChart3, Download, SlidersHorizontal, Table2 } from 'lucide-react';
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

type WorkspaceTab = 'profiler' | 'xray' | 'pipeline' | 'export';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const t = COPY[lang];

  const [dataset, setDataset] = useState<LoadedDataset | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('profiler');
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
  };

  const errorMessage = errorCode ? t.upload.errors[errorCode] : null;

  const tabs: Array<{
    id: WorkspaceTab;
    label: string;
    icon: typeof BarChart3;
    ready: boolean;
  }> = [
    { id: 'profiler', label: t.nav.profiler, icon: BarChart3, ready: true },
    { id: 'xray', label: t.nav.xrayGrid, icon: Table2, ready: false },
    { id: 'pipeline', label: t.nav.pipeline, icon: SlidersHorizontal, ready: false },
    { id: 'export', label: t.nav.export, icon: Download, ready: false },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <TopBar
        lang={lang}
        onLangChange={setLang}
        theme={theme}
        onToggleTheme={toggleTheme}
        hasDataset={Boolean(dataset)}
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

            {/* Workspace Tab Strip */}
            <nav
              aria-label="Workspace views"
              className="flex items-center gap-1 overflow-x-auto border-b border-[var(--border-subtle)]"
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors ${
                      isActive
                        ? 'border-teal-600 text-[var(--text-primary)] dark:border-teal-400'
                        : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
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

            {activeTab === 'profiler' && (
              <ColumnProfiler
                columns={profile.columns}
                rowCount={profile.rowCount}
                t={t}
              />
            )}

            {activeTab === 'xray' && (
              <RoadmapCard
                title={t.comingSoon.xrayTitle}
                desc={t.comingSoon.xrayDesc}
                backLabel={t.comingSoon.backToProfiler}
                onBack={() => setActiveTab('profiler')}
              />
            )}

            {activeTab === 'pipeline' && (
              <RoadmapCard
                title={t.comingSoon.pipelineTitle}
                desc={t.comingSoon.pipelineDesc}
                backLabel={t.comingSoon.backToProfiler}
                onBack={() => setActiveTab('profiler')}
              />
            )}

            {activeTab === 'export' && (
              <RoadmapCard
                title={t.comingSoon.exportTitle}
                desc={t.comingSoon.exportDesc}
                backLabel={t.comingSoon.backToProfiler}
                onBack={() => setActiveTab('profiler')}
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
