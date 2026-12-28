import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import type { ColumnProfile, InferredColumnType } from '../../lib/profiler.d.mts';
import type { CopyDictionary } from '../i18n/copy.ts';
import type { XRayRowFilter } from './XRayGrid.tsx';

interface ColumnProfilerProps {
  columns: ColumnProfile[];
  rowCount: number;
  t: CopyDictionary;
  onInspectColumn?: (colIndex: number, filter: XRayRowFilter) => void;
}

type ColumnFilter = 'all' | 'issues' | 'numeric' | 'categorical' | 'date';
type SortOption = 'original' | 'issuesDesc' | 'missingDesc' | 'nameAsc';

function getIssueTotal(col: ColumnProfile): number {
  return (
    col.missingCount +
    col.outlierCount +
    col.zeroCount +
    col.negativeCount +
    col.typeMismatchCount +
    col.whitespaceCount
  );
}

function formatCompactNumber(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '—';
  const abs = Math.abs(val);
  if (abs >= 1_000_000) return `${(val / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${(val / 1_000).toFixed(1)}k`;
  if (Number.isInteger(val)) return val.toLocaleString();
  return Number(val.toFixed(2)).toLocaleString();
}

function getTypePillClass(type: InferredColumnType): string {
  switch (type) {
    case 'numeric':
      return 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700';
    case 'currency_numeric':
      return 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-900/60';
    case 'date':
      return 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-900/60';
    case 'categorical':
      return 'bg-stone-100 text-stone-700 border-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700';
    case 'empty':
      return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900/60';
    default:
      return 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700';
  }
}

export function ColumnProfiler({
  columns,
  rowCount,
  t,
  onInspectColumn,
}: ColumnProfilerProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ColumnFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('original');

  const counts = useMemo(() => {
    let issues = 0;
    let numeric = 0;
    let categorical = 0;
    let date = 0;
    for (const col of columns) {
      if (getIssueTotal(col) > 0) issues += 1;
      if (col.inferredType === 'numeric' || col.inferredType === 'currency_numeric') numeric += 1;
      if (col.inferredType === 'categorical' || col.inferredType === 'text') categorical += 1;
      if (col.inferredType === 'date') date += 1;
    }
    return { all: columns.length, issues, numeric, categorical, date };
  }, [columns]);

  const filteredColumns = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = columns.filter((col) => {
      if (q && !col.name.toLowerCase().includes(q)) return false;
      if (filter === 'issues') return getIssueTotal(col) > 0;
      if (filter === 'numeric') {
        return col.inferredType === 'numeric' || col.inferredType === 'currency_numeric';
      }
      if (filter === 'categorical') {
        return col.inferredType === 'categorical' || col.inferredType === 'text';
      }
      if (filter === 'date') return col.inferredType === 'date';
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'issuesDesc') {
      sorted.sort((a, b) => getIssueTotal(b) - getIssueTotal(a));
    } else if (sortBy === 'missingDesc') {
      sorted.sort((a, b) => b.missingPercent - a.missingPercent);
    } else if (sortBy === 'nameAsc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }
    return sorted;
  }, [columns, query, filter, sortBy]);

  const filterTabs: Array<{ id: ColumnFilter; label: string; count: number }> = [
    { id: 'all', label: t.profiler.filters.all, count: counts.all },
    { id: 'issues', label: t.profiler.filters.issues, count: counts.issues },
    { id: 'numeric', label: t.profiler.filters.numeric, count: counts.numeric },
    { id: 'categorical', label: t.profiler.filters.categorical, count: counts.categorical },
    { id: 'date', label: t.profiler.filters.date, count: counts.date },
  ];

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {t.profiler.sectionTitle}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">{t.profiler.sectionSubtitle}</p>
        </div>
        <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
          {t.profiler.showingCount(filteredColumns.length, columns.length)}
        </span>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[var(--accent-ink)] bg-[var(--accent-ink)] text-[var(--accent-ink-fg)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'opacity-80' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56 sm:flex-initial">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.profiler.searchPlaceholder}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pr-3 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-teal-600 focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span className="hidden sm:inline">{t.profiler.sortLabel}:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
            >
              <option value="original">{t.profiler.sortOptions.original}</option>
              <option value="issuesDesc">{t.profiler.sortOptions.issuesDesc}</option>
              <option value="missingDesc">{t.profiler.sortOptions.missingDesc}</option>
              <option value="nameAsc">{t.profiler.sortOptions.nameAsc}</option>
            </select>
          </label>
        </div>
      </div>

      {/* Column Cards Grid */}
      {filteredColumns.length === 0 ? (
        <div className="studio-card flex flex-col items-center justify-center px-6 py-12 text-center">
          <p className="text-sm text-[var(--text-secondary)]">{t.profiler.emptyFilter}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
            className="mt-3 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
          >
            {t.actions.clearSearch}
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredColumns.map((col) => (
            <ColumnCard
              key={`${col.index}-${col.name}`}
              col={col}
              rowCount={rowCount}
              t={t}
              onInspectColumn={onInspectColumn}
            />
          ))}
        </div>
      )}
    </section>
  );
}

interface ColumnCardProps {
  col: ColumnProfile;
  rowCount: number;
  t: CopyDictionary;
  onInspectColumn?: (colIndex: number, filter: XRayRowFilter) => void;
}

function ColumnCard({ col, rowCount, t, onInspectColumn }: ColumnCardProps) {
  const filledPercent = Math.max(0, Math.min(100, Number((100 - col.missingPercent).toFixed(1))));
  const hasAnomalies =
    col.missingCount > 0 ||
    col.outlierCount > 0 ||
    col.zeroCount > 0 ||
    col.negativeCount > 0 ||
    col.typeMismatchCount > 0 ||
    col.whitespaceCount > 0;

  return (
    <article className="studio-card flex flex-col justify-between gap-4 p-4">
      <div>
        {/* Card Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                #{col.index + 1}
              </span>
              <h3
                title={col.name}
                className="truncate font-mono text-sm font-semibold text-[var(--text-primary)]"
              >
                {col.name}
              </h3>
            </div>
          </div>

          <span
            className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium ${getTypePillClass(
              col.inferredType
            )}`}
          >
            {t.profiler.typeLabels[col.inferredType]}
          </span>
        </div>

        {/* Completeness Bar + Cardinality */}
        <div className="mt-3.5">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] tabular-nums">
            <span>
              {t.profiler.card.completeness}{' '}
              <strong className="font-mono font-medium text-[var(--text-primary)]">
                {filledPercent}%
              </strong>
            </span>
            <span>
              {t.profiler.card.unique}:{' '}
              <strong className="font-mono font-medium text-[var(--text-primary)]">
                {col.uniqueCount.toLocaleString()}
              </strong>
            </span>
          </div>
          <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className="h-full bg-emerald-600/80 dark:bg-emerald-500/80"
              style={{ width: `${filledPercent}%` }}
            />
            {col.missingPercent > 0 && (
              <div
                className="h-full bg-rose-500"
                style={{ width: `${col.missingPercent}%` }}
              />
            )}
          </div>
        </div>

        {/* Semantic Issue Chips */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {!hasAnomalies && (
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
              <Check className="h-3 w-3" />
              {t.profiler.card.cleanBadge}
            </span>
          )}

          {col.missingCount > 0 && (
            <IssueChip
              label={t.profiler.card.missing}
              value={`${col.missingCount.toLocaleString()} (${col.missingPercent}%)`}
              tone="rose"
              title={t.profiler.card.inspectInGrid}
              onClick={onInspectColumn ? () => onInspectColumn(col.index, 'missing') : undefined}
            />
          )}
          {col.outlierCount > 0 && (
            <IssueChip
              label={t.profiler.card.outliers}
              value={col.outlierCount.toLocaleString()}
              tone="violet"
              title={t.profiler.card.inspectInGrid}
              onClick={onInspectColumn ? () => onInspectColumn(col.index, 'outlier') : undefined}
            />
          )}
          {col.zeroCount > 0 && (
            <IssueChip
              label={t.profiler.card.zeros}
              value={col.zeroCount.toLocaleString()}
              tone="amber"
              title={t.profiler.card.inspectInGrid}
              onClick={onInspectColumn ? () => onInspectColumn(col.index, 'zeroNeg') : undefined}
            />
          )}
          {col.negativeCount > 0 && (
            <IssueChip
              label={t.profiler.card.negatives}
              value={col.negativeCount.toLocaleString()}
              tone="amber"
              title={t.profiler.card.inspectInGrid}
              onClick={onInspectColumn ? () => onInspectColumn(col.index, 'zeroNeg') : undefined}
            />
          )}
          {col.typeMismatchCount > 0 && (
            <IssueChip
              label={t.profiler.card.mismatch}
              value={col.typeMismatchCount.toLocaleString()}
              tone="orange"
              title={t.profiler.card.inspectInGrid}
              onClick={onInspectColumn ? () => onInspectColumn(col.index, 'mismatch') : undefined}
            />
          )}
          {col.whitespaceCount > 0 && (
            <IssueChip
              label={t.profiler.card.whitespace}
              value={col.whitespaceCount.toLocaleString()}
              tone="neutral"
            />
          )}
          {col.formattedNumericCount > 0 && (
            <IssueChip
              label={t.profiler.card.formattedCurrency}
              value={col.formattedNumericCount.toLocaleString()}
              tone="teal"
            />
          )}
        </div>
      </div>

      {/* Bottom: Numeric Quartile Strip OR Categorical Top Values */}
      <div className="border-t border-[var(--border-subtle)] pt-3">
        {col.stats ? (
          <NumericStatsBlock stats={col.stats} t={t} />
        ) : (
          <TopValuesBlock topValues={col.topValues} rowCount={rowCount} t={t} />
        )}
      </div>
    </article>
  );
}

function IssueChip({
  label,
  value,
  tone,
  title,
  onClick,
}: {
  label: string;
  value: string;
  tone: 'rose' | 'violet' | 'amber' | 'orange' | 'teal' | 'neutral';
  title?: string;
  onClick?: () => void;
}) {
  const toneClasses: Record<typeof tone, string> = {
    rose: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300',
    violet:
      'border-violet-200 bg-violet-50 text-violet-800 dark:border-violet-900/60 dark:bg-violet-950/40 dark:text-violet-300',
    amber:
      'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
    orange:
      'border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-900/60 dark:bg-orange-950/40 dark:text-orange-300',
    teal: 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300',
    neutral:
      'border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]',
  };

  const baseClass = `inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tabular-nums ${toneClasses[tone]}`;

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title}
        className={`${baseClass} cursor-pointer transition-opacity hover:opacity-80`}
      >
        <span>{label}</span>
        <span className="font-mono font-semibold">{value}</span>
      </button>
    );
  }

  return (
    <span className={baseClass}>
      <span>{label}</span>
      <span className="font-mono font-semibold">{value}</span>
    </span>
  );
}

function NumericStatsBlock({
  stats,
  t,
}: {
  stats: NonNullable<ColumnProfile['stats']>;
  t: CopyDictionary;
}) {
  const hasRange =
    stats.min !== null &&
    stats.max !== null &&
    stats.q1 !== null &&
    stats.q3 !== null &&
    stats.median !== null &&
    stats.max > stats.min;

  const span = hasRange ? (stats.max as number) - (stats.min as number) : 1;
  const pct = (v: number) => Math.max(0, Math.min(100, ((v - (stats.min as number)) / span) * 100));

  const q1Pct = hasRange ? pct(stats.q1 as number) : 25;
  const q3Pct = hasRange ? pct(stats.q3 as number) : 75;
  const medPct = hasRange ? pct(stats.median as number) : 50;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
        <span>{t.profiler.card.distributionTitle}</span>
        <span className="font-mono tabular-nums">
          {t.profiler.card.statStd}: {formatCompactNumber(stats.std)}
        </span>
      </div>

      {/* Minimal Tukey Boxplot Strip */}
      <div className="relative h-5 w-full">
        <div className="absolute top-1/2 right-0 left-0 h-px -translate-y-1/2 bg-[var(--border-strong)]" />
        <div className="absolute top-1 bottom-1 left-0 w-px bg-[var(--border-strong)]" />
        <div className="absolute top-1 right-0 bottom-1 w-px bg-[var(--border-strong)]" />
        {hasRange && (
          <>
            <div
              className="absolute top-1 bottom-1 rounded-sm border border-teal-600/60 bg-teal-600/15 dark:border-teal-400/60 dark:bg-teal-400/20"
              style={{
                left: `${q1Pct}%`,
                width: `${Math.max(2, q3Pct - q1Pct)}%`,
              }}
            />
            <div
              className="absolute top-0.5 bottom-0.5 w-0.5 rounded-full bg-teal-700 dark:bg-teal-300"
              style={{ left: `${medPct}%` }}
            />
          </>
        )}
      </div>

      {/* 6-Stat Readout Grid */}
      <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 rounded-lg bg-[var(--bg-subtle)] p-2.5 text-[11px] tabular-nums">
        <StatCell label={t.profiler.card.statMin} value={formatCompactNumber(stats.min)} />
        <StatCell label={t.profiler.card.statMedian} value={formatCompactNumber(stats.median)} />
        <StatCell label={t.profiler.card.statMax} value={formatCompactNumber(stats.max)} />
        <StatCell label={t.profiler.card.statQ1} value={formatCompactNumber(stats.q1)} />
        <StatCell label={t.profiler.card.statMean} value={formatCompactNumber(stats.mean)} />
        <StatCell label={t.profiler.card.statQ3} value={formatCompactNumber(stats.q3)} />
      </div>

      {/* Exact IQR 1.5x Fence Readout */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span>{t.profiler.card.iqrFenceLabel}</span>
        {stats.lowerFence !== null && stats.upperFence !== null ? (
          <span className="font-mono text-[var(--text-secondary)] tabular-nums">
            [{formatCompactNumber(stats.lowerFence)}, {formatCompactNumber(stats.upperFence)}]
          </span>
        ) : (
          <span className="truncate text-[10px]">{t.profiler.card.iqrInsufficient}</span>
        )}
      </div>
    </div>
  );
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-[10px] text-[var(--text-muted)]">{label}</span>
      <span className="font-mono text-xs font-medium text-[var(--text-primary)]">{value}</span>
    </div>
  );
}

function TopValuesBlock({
  topValues,
  rowCount,
  t,
}: {
  topValues: ColumnProfile['topValues'];
  rowCount: number;
  t: CopyDictionary;
}) {
  if (topValues.length === 0) {
    return <p className="text-xs text-[var(--text-muted)]">{t.profiler.card.noValues}</p>;
  }

  const maxCount = topValues[0].count || 1;

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-[var(--text-muted)]">{t.profiler.card.topValuesTitle}</p>
      <div className="space-y-1.5">
        {topValues.slice(0, 4).map((entry) => {
          const barWidth = Math.max(4, Math.round((entry.count / maxCount) * 100));
          const share = rowCount > 0 ? Math.round((entry.count / rowCount) * 100) : 0;
          return (
            <div key={entry.value} className="space-y-0.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span
                  title={entry.value}
                  className="truncate font-mono text-[11px] text-[var(--text-primary)]"
                >
                  {entry.value}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  {entry.count.toLocaleString()} ({share}%)
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full rounded-full bg-zinc-400/80 dark:bg-zinc-500/80"
                  style={{ width: `${barWidth}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
