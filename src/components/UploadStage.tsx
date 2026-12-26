import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  FileSpreadsheet,
  Lock,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { SAMPLE_DATASETS } from '../../lib/samples.mjs';
import type { SampleDatasetMeta } from '../../lib/samples.d.mts';
import type { CopyDictionary, Lang } from '../i18n/copy.ts';
import type { StoredSessionRecord } from '../store/historyDb.ts';
import { formatRelativeTime } from './HistoryDrawer.tsx';

interface UploadStageProps {
  lang: Lang;
  t: CopyDictionary;
  isLoading: boolean;
  errorMessage: string | null;
  recentSessions: StoredSessionRecord[];
  onFileSelected: (file: File) => void;
  onSampleSelected: (sample: SampleDatasetMeta) => void;
  onResumeSession: (record: StoredSessionRecord) => void;
  onDeleteSession: (id: string) => void;
}

const SAMPLE_BADGES: Record<string, { rows: number; cols: number; delim: string }> = {
  'global-superstore-dirty': { rows: 38, cols: 10, delim: ',' },
  'ecommerce-id-dirty': { rows: 24, cols: 9, delim: ';' },
};

export function UploadStage({
  lang,
  t,
  isLoading,
  errorMessage,
  recentSessions,
  onFileSelected,
  onSampleSelected,
  onResumeSession,
  onDeleteSession,
}: UploadStageProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Editorial Hero */}
      <div className="max-w-3xl">
        <p className="font-mono text-[11px] font-medium tracking-wider text-teal-700 uppercase dark:text-teal-400">
          {t.upload.eyebrow}
        </p>
        <h1 className="mt-2.5 text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {t.upload.headline}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[var(--text-secondary)]">
          {t.upload.subheadline}
        </p>
      </div>

      {/* Dropzone Card */}
      <section className="mt-8">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setIsDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => {
            if (!isLoading) inputRef.current?.click();
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isLoading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`studio-card group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
            isDragging
              ? 'border-teal-600 bg-teal-50/50 dark:border-teal-400 dark:bg-teal-950/20'
              : 'border-[var(--border-strong)] hover:border-teal-600/70 dark:hover:border-teal-400/70'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".csv,.tsv,.txt,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = '';
            }}
          />

          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition-transform group-hover:-translate-y-0.5">
            <UploadCloud className="h-6 w-6" />
          </div>

          <h2 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
            {isLoading
              ? t.actions.loading
              : isDragging
                ? t.upload.dropActiveTitle
                : t.upload.dropTitle}
          </h2>
          <p className="mt-1.5 max-w-lg text-sm text-[var(--text-secondary)]">
            {t.upload.dropHint}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-ink)] px-4 py-2 text-sm font-medium text-[var(--accent-ink-fg)] transition-opacity group-hover:opacity-90">
              {t.actions.chooseFile}
            </span>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {t.upload.formatsBadge}
            </span>
          </div>

          <div className="mt-6 flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>{t.upload.localGuarantee}</span>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </section>

      {/* Recent Local Sessions (IndexedDB) */}
      {recentSessions.length > 0 && (
        <section className="mt-9">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[var(--text-muted)]" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t.history.sectionTitle}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">{t.history.sectionSubtitle}</p>
            </div>
          </div>

          <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
            {recentSessions.slice(0, 4).map((item) => {
              const enabledSteps = item.steps.filter((s) => s.enabled !== false).length;
              return (
                <div
                  key={item.id}
                  className="studio-card flex flex-col justify-between gap-3 p-4 transition-colors hover:border-[var(--border-strong)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        title={item.fileName}
                        className="truncate font-mono text-xs font-semibold text-[var(--text-primary)]"
                      >
                        {item.fileName}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {item.rowCount.toLocaleString()}×{item.colCount} ·{' '}
                        {t.history.scoreDiff(item.beforeScore, item.afterScore)} ·{' '}
                        {formatRelativeTime(item.updatedAt, t)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(item.id)}
                      aria-label={t.history.deleteAria}
                      title={t.history.deleteAria}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {enabledSteps > 0 ? (
                      <span className="rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] text-teal-800 dark:bg-teal-950/50 dark:text-teal-300">
                        {t.history.stepsBadge(enabledSteps)}
                      </span>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => onResumeSession(item)}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
                    >
                      <span>{t.history.resumeCta}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Built-in Dirty Sample Datasets */}
      <section className="mt-10">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            {t.upload.samplesHeading}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {t.upload.samplesSubheading}
          </p>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {SAMPLE_DATASETS.map((sample) => {
            const meta = SAMPLE_BADGES[sample.id];
            return (
              <button
                key={sample.id}
                type="button"
                disabled={isLoading}
                onClick={() => onSampleSelected(sample)}
                className="studio-card group flex cursor-pointer flex-col justify-between p-5 text-left transition-colors hover:border-[var(--border-strong)] disabled:opacity-60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      {sample.fileName}
                    </span>
                    {meta && (
                      <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                        {meta.rows}×{meta.cols} · &quot;{meta.delim}&quot;
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-[15px] font-semibold text-[var(--text-primary)]">
                    {sample.title[lang]}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {sample.description[lang]}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400">
                  <span>{t.upload.loadSampleCta}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quiet Editorial 3-Step Workflow Strip */}
      <section className="mt-12 border-t border-[var(--border-subtle)] pt-8">
        <h2 className="font-mono text-[11px] font-medium tracking-wider text-[var(--text-muted)] uppercase">
          {t.upload.workflowHeading}
        </h2>
        <div className="mt-4 grid gap-6 sm:grid-cols-3">
          {t.upload.workflowSteps.map((item) => (
            <div key={item.step}>
              <span className="font-mono text-xs font-medium text-[var(--text-muted)]">
                {item.step}
              </span>
              <h3 className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
