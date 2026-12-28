import { CheckCircle2, FileSpreadsheet, Layers } from 'lucide-react';
import type { DatasetProfile } from '../../lib/profiler.d.mts';
import type { CopyDictionary } from '../i18n/copy.ts';
import { formatBytes, type LoadedDataset } from '../utils/fileLoader.ts';

interface HealthSummaryProps {
  dataset: LoadedDataset;
  profile: DatasetProfile;
  rawProfile?: DatasetProfile;
  activeStepCount?: number;
  viewMode?: 'cleaned' | 'raw';
  onViewModeChange?: (mode: 'cleaned' | 'raw') => void;
  t: CopyDictionary;
  onSheetChange?: (sheetName: string) => void;
  isSwitchingSheet?: boolean;
}

function getHealthBand(score: number, t: CopyDictionary) {
  if (score >= 85) {
    return {
      label: t.summary.healthBands.clean,
      stroke: '#059669',
      badgeClass:
        'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/60',
    };
  }
  if (score >= 70) {
    return {
      label: t.summary.healthBands.fair,
      stroke: '#0D9488',
      badgeClass:
        'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-900/60',
    };
  }
  if (score >= 45) {
    return {
      label: t.summary.healthBands.needsWork,
      stroke: '#D97706',
      badgeClass:
        'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/60',
    };
  }
  return {
    label: t.summary.healthBands.critical,
    stroke: '#E11D48',
    badgeClass:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900/60',
  };
}

function getDelimiterLabel(delimiter: string, t: CopyDictionary): string {
  if (delimiter === ';') return t.summary.meta.semicolon;
  if (delimiter === '\t') return t.summary.meta.tab;
  return t.summary.meta.comma;
}

export function HealthSummary({
  dataset,
  profile,
  rawProfile,
  activeStepCount = 0,
  viewMode = 'cleaned',
  onViewModeChange,
  t,
  onSheetChange,
  isSwitchingSheet = false,
}: HealthSummaryProps) {
  const scoreDelta =
    rawProfile && viewMode === 'cleaned' && activeStepCount > 0
      ? profile.healthScore - rawProfile.healthScore
      : 0;
  const band = getHealthBand(profile.healthScore, t);
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (profile.healthScore / 100) * circumference;

  const penaltyEntries: Array<{ key: string; label: string; value: number; dot: string }> = [
    {
      key: 'missing',
      label: t.summary.penalties.missing,
      value: profile.penalties.missing,
      dot: 'bg-rose-500',
    },
    {
      key: 'duplicates',
      label: t.summary.penalties.duplicates,
      value: profile.penalties.duplicates,
      dot: 'bg-sky-500',
    },
    {
      key: 'outliers',
      label: t.summary.penalties.outliers,
      value: profile.penalties.outliers,
      dot: 'bg-violet-500',
    },
    {
      key: 'typeMismatch',
      label: t.summary.penalties.typeMismatch,
      value: profile.penalties.typeMismatch,
      dot: 'bg-orange-500',
    },
    {
      key: 'zeroOrNegative',
      label: t.summary.penalties.zeroOrNegative,
      value: profile.penalties.zeroOrNegative,
      dot: 'bg-amber-500',
    },
    {
      key: 'whitespace',
      label: t.summary.penalties.whitespace,
      value: profile.penalties.whitespace,
      dot: 'bg-zinc-400',
    },
  ].filter((item) => item.value > 0);

  const problemRowPct =
    profile.rowCount > 0
      ? Math.round((profile.totals.problematicRows / profile.rowCount) * 100)
      : 0;
  const zeroNegTotal = profile.totals.zeros + profile.totals.negatives;

  return (
    <section className="space-y-4">
      {/* Dataset File Metadata Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-[var(--text-secondary)]" />
            <h1 className="font-mono text-base font-semibold text-[var(--text-primary)]">
              {dataset.fileName}
            </h1>
          </div>

          <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
            {dataset.source === 'sample' ? t.summary.meta.sampleTag : t.summary.meta.uploadedTag}
          </span>

          <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
            {formatBytes(dataset.fileSize)}
          </span>

          {dataset.format !== 'xlsx' && (
            <span className="font-mono text-xs text-[var(--text-muted)]">
              · {t.summary.meta.delimiter}: {getDelimiterLabel(dataset.delimiter, t)}
            </span>
          )}

          {activeStepCount > 0 && (
            <span className="rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-medium text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-300">
              {t.summary.meta.pipelineActiveBadge(activeStepCount)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Cleaned / Raw A-B toggle when pipeline has active steps */}
          {activeStepCount > 0 && onViewModeChange && (
            <div
              role="group"
              aria-label="Dataset view mode"
              className="inline-flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5 text-[11px] font-medium"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('cleaned')}
                className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
                  viewMode === 'cleaned'
                    ? 'bg-[var(--accent-ink)] text-[var(--accent-ink-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.summary.meta.viewCleaned}
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('raw')}
                className={`cursor-pointer rounded-md px-2.5 py-1 transition-colors ${
                  viewMode === 'raw'
                    ? 'bg-[var(--accent-ink)] text-[var(--accent-ink-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.summary.meta.viewRaw}
              </button>
            </div>
          )}

          {/* Multi-sheet switcher for Excel workbooks */}
          {dataset.sheetNames.length > 1 && onSheetChange && (
            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <Layers className="h-3.5 w-3.5" />
              <span>{t.summary.meta.sheet}:</span>
              <select
                value={dataset.activeSheet || dataset.sheetNames[0]}
                disabled={isSwitchingSheet}
                onChange={(e) => onSheetChange(e.target.value)}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
              >
                {dataset.sheetNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Main Summary Grid */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Data Health Score Gauge + Transparent Penalty Breakdown */}
        <div className="studio-card flex flex-col justify-between gap-4 p-5 lg:col-span-5">
          <div className="flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0">
              <svg viewBox="0 0 84 84" className="h-20 w-20 -rotate-90">
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke="var(--border-subtle)"
                  strokeWidth="6.5"
                />
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke={band.stroke}
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                  {profile.healthScore}
                </span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">/100</span>
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {t.summary.healthScoreLabel}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${band.badgeClass}`}
                >
                  {band.label}
                </span>
                {scoreDelta !== 0 && rawProfile && (
                  <span
                    className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      scoreDelta > 0
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
                    }`}
                  >
                    {scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta}{' '}
                    <span className="ml-1 font-sans text-[10px] font-normal opacity-80">
                      ({t.summary.meta.beforeScoreLabel(rawProfile.healthScore)})
                    </span>
                  </span>
                )}
              </div>
              <p className="mt-2 text-[11px] text-[var(--text-muted)] tabular-nums">
                {profile.totals.problematicRows.toLocaleString()} / {profile.rowCount.toLocaleString()}{' '}
                {t.summary.kpis.problemRows.toLowerCase()} ({problemRowPct}%)
              </p>
            </div>
          </div>

          <div className="border-t border-[var(--border-subtle)] pt-3">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              {t.summary.scoreFormulaTitle}
            </p>
            {penaltyEntries.length === 0 ? (
              <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.summary.noPenalties}
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {penaltyEntries.map((item) => (
                  <span
                    key={item.key}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums"
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
                    <span>{item.label}</span>
                    <span className="font-mono font-medium text-[var(--text-primary)]">
                      −{item.value}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: 6 Compact KPI Tiles */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
          <KpiTile
            label={`${t.summary.kpis.rows} × ${t.summary.kpis.columns}`}
            value={`${profile.rowCount.toLocaleString()} × ${profile.colCount.toLocaleString()}`}
            sub={`${profile.totalCells.toLocaleString()} ${t.summary.kpis.cellsUnit}`}
          />
          <KpiTile
            label={t.summary.kpis.missing}
            value={profile.totals.missing.toLocaleString()}
            sub={`${profile.totals.rowsWithMissing.toLocaleString()} ${t.summary.kpis.rowsUnit}`}
            dotClass={profile.totals.missing > 0 ? 'bg-rose-500' : 'bg-emerald-500'}
          />
          <KpiTile
            label={t.summary.kpis.outliers}
            value={profile.totals.outliers.toLocaleString()}
            sub={`${profile.totals.rowsWithOutliers.toLocaleString()} ${t.summary.kpis.rowsUnit}`}
            dotClass={profile.totals.outliers > 0 ? 'bg-violet-500' : 'bg-emerald-500'}
          />
          <KpiTile
            label={t.summary.kpis.zeroNeg}
            value={`${profile.totals.zeros.toLocaleString()} / ${profile.totals.negatives.toLocaleString()}`}
            sub={`${profile.totals.rowsWithZerosOrNegatives.toLocaleString()} ${t.summary.kpis.rowsUnit}`}
            dotClass={zeroNegTotal > 0 ? 'bg-amber-500' : 'bg-emerald-500'}
          />
          <KpiTile
            label={t.summary.kpis.duplicates}
            value={profile.totals.duplicates.toLocaleString()}
            sub={
              profile.rowCount > 0
                ? `${((profile.totals.duplicates / profile.rowCount) * 100).toFixed(1)}%`
                : '0%'
            }
            dotClass={profile.totals.duplicates > 0 ? 'bg-sky-500' : 'bg-emerald-500'}
          />
          <KpiTile
            label={t.summary.kpis.problemRows}
            value={`${problemRowPct}%`}
            sub={`${profile.totals.problematicRows.toLocaleString()} / ${profile.rowCount.toLocaleString()}`}
            dotClass={profile.totals.problematicRows > 0 ? 'bg-orange-500' : 'bg-emerald-500'}
          />
        </div>
      </div>
    </section>
  );
}

interface KpiTileProps {
  label: string;
  value: string;
  sub: string;
  dotClass?: string;
}

function KpiTile({ label, value, sub, dotClass }: KpiTileProps) {
  return (
    <div className="studio-card flex flex-col justify-between p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{label}</span>
        {dotClass && <span className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`} />}
      </div>
      <div className="mt-3">
        <p className="font-mono text-xl font-semibold text-[var(--text-primary)] tabular-nums">
          {value}
        </p>
        <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
          {sub}
        </p>
      </div>
    </div>
  );
}
