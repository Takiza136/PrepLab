import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { generateAuditMarkdown, generatePandasScript } from '../../lib/codegen.mjs';
import type { PipelineRunResult, PipelineStep } from '../../lib/preprocessor.d.mts';
import type { CopyDictionary, Lang } from '../i18n/copy.ts';
import {
  buildCleanedBaseName,
  downloadCleanCsv,
  downloadCleanXlsx,
  downloadRecipeJson,
  downloadTextFile,
} from '../utils/exporter.ts';

interface ExportCenterProps {
  fileName: string;
  sourceDelimiter: string;
  steps: PipelineStep[];
  result: PipelineRunResult;
  lang: Lang;
  t: CopyDictionary;
}

type CodeViewTab = 'python' | 'audit';

export function ExportCenter({
  fileName,
  sourceDelimiter,
  steps,
  result,
  lang,
  t,
}: ExportCenterProps) {
  const [csvDelimiter, setCsvDelimiter] = useState<string>(sourceDelimiter || ',');
  const [includeBom, setIncludeBom] = useState<boolean>(true);
  const [codeTab, setCodeTab] = useState<CodeViewTab>('python');
  const [copiedTarget, setCopiedTarget] = useState<CodeViewTab | null>(null);
  const [isExportingXlsx, setIsExportingXlsx] = useState(false);
  const [xlsxError, setXlsxError] = useState<string | null>(null);

  useEffect(() => {
    setCsvDelimiter(sourceDelimiter || ',');
  }, [sourceDelimiter]);

  const activeStepCount = useMemo(
    () => steps.filter((s) => s.enabled !== false).length,
    [steps]
  );

  const pandasScript = useMemo(
    () =>
      generatePandasScript({
        fileName,
        delimiter: sourceDelimiter || ',',
        steps,
      }),
    [fileName, sourceDelimiter, steps]
  );

  const auditMarkdown = useMemo(
    () =>
      generateAuditMarkdown({
        fileName,
        beforeProfile: result.beforeProfile,
        afterProfile: result.afterProfile,
        steps,
        lang,
      }),
    [fileName, result.beforeProfile, result.afterProfile, steps, lang]
  );

  const baseName = buildCleanedBaseName(fileName);

  const handleCopy = async (target: CodeViewTab) => {
    const content = target === 'python' ? pandasScript : auditMarkdown;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedTarget(target);
      window.setTimeout(() => {
        setCopiedTarget((curr) => (curr === target ? null : curr));
      }, 2000);
    } catch {
      // Fallback copy via temporary textarea
      const area = document.createElement('textarea');
      area.value = content;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopiedTarget(target);
      window.setTimeout(() => {
        setCopiedTarget((curr) => (curr === target ? null : curr));
      }, 2000);
    }
  };

  const handleDownloadXlsx = async () => {
    setIsExportingXlsx(true);
    setXlsxError(null);
    try {
      await downloadCleanXlsx({
        columns: result.columns,
        rows: result.rows,
        fileName,
      });
    } catch {
      setXlsxError(t.exportCenter.xlsxError);
    } finally {
      setIsExportingXlsx(false);
    }
  };

  const activeCodeText = codeTab === 'python' ? pandasScript : auditMarkdown;
  const codeLines = useMemo(() => activeCodeText.replace(/\n$/, '').split('\n'), [activeCodeText]);

  return (
    <section className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {t.exportCenter.sectionTitle}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">{t.exportCenter.sectionSubtitle}</p>
        </div>

        <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
          {t.exportCenter.readySummary(result.rows.length, result.columns.length, activeStepCount)}
        </span>
      </div>

      {activeStepCount === 0 && (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-4 py-2.5 text-xs text-[var(--text-secondary)]">
          {t.exportCenter.noStepsHint}
        </div>
      )}

      {/* Main 2-Column Export Workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Data & Recipe Downloads */}
        <div className="space-y-4 lg:col-span-5">
          {/* Card 1: Clean CSV / TSV */}
          <div className="studio-card space-y-3.5 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[var(--text-secondary)]" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.exportCenter.csvCardTitle}
                </h3>
              </div>
              <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                .{csvDelimiter === '\t' ? 'tsv' : 'csv'}
              </span>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.exportCenter.csvCardDesc}
            </p>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
                <span>{t.exportCenter.delimiterLabel}</span>
                <select
                  value={csvDelimiter}
                  onChange={(e) => setCsvDelimiter(e.target.value)}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
                >
                  <option value=",">{t.summary.meta.comma}</option>
                  <option value=";">{t.summary.meta.semicolon}</option>
                  <option value={'\t'}>{t.summary.meta.tab}</option>
                </select>
              </label>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={includeBom}
                  onChange={(e) => setIncludeBom(e.target.checked)}
                  className="accent-teal-600"
                />
                <span>{t.exportCenter.bomLabel}</span>
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                downloadCleanCsv({
                  columns: result.columns,
                  rows: result.rows,
                  fileName,
                  delimiter: csvDelimiter,
                  bom: includeBom,
                })
              }
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-ink)] px-4 py-2 text-xs font-medium text-[var(--accent-ink-fg)] transition-opacity hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.exportCenter.downloadCsvBtn}</span>
            </button>
          </div>

          {/* Card 2: Clean Excel Workbook (.xlsx) */}
          <div className="studio-card space-y-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.exportCenter.xlsxCardTitle}
                </h3>
              </div>
              <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                .xlsx
              </span>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.exportCenter.xlsxCardDesc}
            </p>

            {xlsxError && (
              <p className="flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{xlsxError}</span>
              </p>
            )}

            <button
              type="button"
              disabled={isExportingXlsx}
              onClick={handleDownloadXlsx}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>
                {isExportingXlsx ? t.exportCenter.exportingBtn : t.exportCenter.downloadXlsxBtn}
              </span>
            </button>
          </div>

          {/* Card 3: Pipeline Recipe JSON */}
          <div className="studio-card space-y-3 p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileJson className="h-4 w-4 text-[var(--text-secondary)]" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.exportCenter.recipeCardTitle}
                </h3>
              </div>
              <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                .json
              </span>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.exportCenter.recipeCardDesc}
            </p>

            <button
              type="button"
              onClick={() =>
                downloadRecipeJson({
                  fileName,
                  delimiter: sourceDelimiter || ',',
                  steps,
                  beforeProfile: result.beforeProfile,
                  afterProfile: result.afterProfile,
                })
              }
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{t.exportCenter.downloadJsonBtn}</span>
            </button>
          </div>
        </div>

        {/* Right: Auto-Generated Python (pandas) & Markdown Audit Report */}
        <div className="studio-card flex flex-col overflow-hidden lg:col-span-7">
          {/* Top Tabs & Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-4 py-2.5">
            <div className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setCodeTab('python')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors ${
                  codeTab === 'python'
                    ? 'bg-[var(--accent-ink)] text-[var(--accent-ink-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                <span>{t.exportCenter.codeTabPython}</span>
              </button>
              <button
                type="button"
                onClick={() => setCodeTab('audit')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors ${
                  codeTab === 'audit'
                    ? 'bg-[var(--accent-ink)] text-[var(--accent-ink-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>{t.exportCenter.codeTabAudit}</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCopy(codeTab)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
              >
                {copiedTarget === codeTab ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{t.exportCenter.copiedBtn}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{t.exportCenter.copyBtn}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (codeTab === 'python') {
                    downloadTextFile(
                      pandasScript,
                      `${baseName}_pipeline.py`,
                      'text/x-python;charset=utf-8'
                    );
                  } else {
                    downloadTextFile(
                      auditMarkdown,
                      `${baseName}_audit_report.md`,
                      'text/markdown;charset=utf-8'
                    );
                  }
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[var(--accent-ink)] px-2.5 py-1 text-xs font-medium text-[var(--accent-ink-fg)] transition-opacity hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {codeTab === 'python' ? t.exportCenter.downloadPyBtn : t.exportCenter.downloadMdBtn}
                </span>
              </button>
            </div>
          </div>

          <div className="border-b border-[var(--border-subtle)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
            {codeTab === 'python' ? t.exportCenter.pythonNote : t.exportCenter.auditNote}
          </div>

          {/* Scrollable Monospace Code Surface */}
          <div className="max-h-[480px] flex-1 overflow-auto bg-[var(--bg-canvas)] p-4">
            <pre className="m-0 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
              <code>
                {codeLines.map((line, i) => (
                  <div key={i} className="flex gap-4">
                    <span className="w-7 shrink-0 text-right text-[11px] text-[var(--text-muted)] select-none tabular-nums">
                      {i + 1}
                    </span>
                    <span className="whitespace-pre">{line || ' '}</span>
                  </div>
                ))}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
