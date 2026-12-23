import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  EyeOff,
  Search,
  X,
} from 'lucide-react';
import { isMissingValue, parseNumericCell } from '../../lib/profiler.mjs';
import type {
  CellIssueKind,
  ColumnProfile,
  DatasetProfile,
  InferredColumnType,
  RowFlag,
} from '../../lib/profiler.d.mts';
import type { CopyDictionary } from '../i18n/copy.ts';

export type XRayRowFilter =
  | 'all'
  | 'issues'
  | 'missing'
  | 'outlier'
  | 'zeroNeg'
  | 'mismatch'
  | 'duplicate';

interface XRayGridProps {
  columns: string[];
  rows: string[][];
  profile: DatasetProfile;
  t: CopyDictionary;
  initialFilter?: XRayRowFilter;
  initialColumnIndex?: number | null;
  filterRequestVersion?: number;
}

interface SelectedCell {
  rowIndex: number;
  colIndex: number;
}

type SortDirection = 'asc' | 'desc';

const PAGE_SIZES = [25, 50, 100, 250];

function formatStatNumber(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  if (Number.isInteger(val)) return val.toLocaleString();
  return Number(val.toFixed(2)).toLocaleString();
}

function getShortTypeTag(type: InferredColumnType): string {
  switch (type) {
    case 'numeric':
      return 'num';
    case 'currency_numeric':
      return '$/Rp';
    case 'date':
      return 'date';
    case 'categorical':
      return 'cat';
    case 'empty':
      return 'null';
    default:
      return 'txt';
  }
}

function hasWhitespaceNoise(raw: string): boolean {
  if (isMissingValue(raw)) return false;
  return raw !== raw.trim() || /\s{2,}/.test(raw.trim());
}

function pickPrimaryIssue(issues: CellIssueKind[] | undefined): CellIssueKind | null {
  if (!issues || issues.length === 0) return null;
  const order: CellIssueKind[] = ['missing', 'type_mismatch', 'outlier', 'negative', 'zero'];
  for (const kind of order) {
    if (issues.includes(kind)) return kind;
  }
  return issues[0];
}

function getCellToneClasses(primary: CellIssueKind | null): {
  cellBg: string;
  badgeClass: string;
} {
  switch (primary) {
    case 'missing':
      return {
        cellBg: 'bg-rose-50/90 dark:bg-rose-950/35',
        badgeClass:
          'border-rose-200 bg-rose-100/90 text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/80 dark:text-rose-300',
      };
    case 'type_mismatch':
      return {
        cellBg: 'bg-orange-50/90 dark:bg-orange-950/35',
        badgeClass:
          'border-orange-200 bg-orange-100/90 text-orange-800 dark:border-orange-900/70 dark:bg-orange-950/80 dark:text-orange-300',
      };
    case 'outlier':
      return {
        cellBg: 'bg-violet-50/90 dark:bg-violet-950/35',
        badgeClass:
          'border-violet-200 bg-violet-100/90 text-violet-800 dark:border-violet-900/70 dark:bg-violet-950/80 dark:text-violet-300',
      };
    case 'negative':
      return {
        cellBg: 'bg-amber-50/95 dark:bg-amber-950/35',
        badgeClass:
          'border-amber-200 bg-amber-100/90 text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/80 dark:text-amber-300',
      };
    case 'zero':
      return {
        cellBg: 'bg-amber-50/70 dark:bg-amber-950/20',
        badgeClass:
          'border-amber-200 bg-amber-100/80 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/70 dark:text-amber-300',
      };
    default:
      return { cellBg: '', badgeClass: '' };
  }
}

function getIssueBadgeText(kind: CellIssueKind, t: CopyDictionary): string {
  switch (kind) {
    case 'missing':
      return t.xray.badges.missing;
    case 'outlier':
      return t.xray.badges.outlier;
    case 'zero':
      return t.xray.badges.zero;
    case 'negative':
      return t.xray.badges.negative;
    case 'type_mismatch':
      return t.xray.badges.mismatch;
  }
}

function rowMatchesFilter(
  flag: RowFlag | null,
  filter: XRayRowFilter,
  selectedCol: number | null
): boolean {
  if (filter === 'all') return true;
  if (!flag) return false;
  if (filter === 'duplicate') return flag.isDuplicate;

  const kinds: CellIssueKind[] =
    selectedCol !== null ? flag.cells[selectedCol] || [] : Object.values(flag.cells).flat();

  if (filter === 'issues') {
    return selectedCol !== null ? kinds.length > 0 : true;
  }
  if (filter === 'missing') return kinds.includes('missing');
  if (filter === 'outlier') return kinds.includes('outlier');
  if (filter === 'zeroNeg') return kinds.includes('zero') || kinds.includes('negative');
  if (filter === 'mismatch') return kinds.includes('type_mismatch');
  return true;
}

function buildCellTooltip(
  rawValue: string,
  issues: CellIssueKind[],
  colProfile: ColumnProfile | undefined,
  rowFlag: RowFlag | null,
  t: CopyDictionary
): string {
  const notes: string[] = [];
  if (issues.includes('missing')) {
    notes.push(`${t.xray.badges.missing}: "${rawValue}"`);
  }
  if (issues.includes('outlier') && colProfile?.stats) {
    const { lowerFence, upperFence } = colProfile.stats;
    if (lowerFence !== null && upperFence !== null) {
      notes.push(
        t.xray.inspector.iqrRangeNote(formatStatNumber(lowerFence), formatStatNumber(upperFence))
      );
    } else {
      notes.push(t.xray.badges.outlier);
    }
  }
  if (issues.includes('negative')) notes.push(t.profiler.card.negatives);
  if (issues.includes('zero')) notes.push(t.profiler.card.zeros);
  if (issues.includes('type_mismatch')) notes.push(t.profiler.card.mismatch);
  if (hasWhitespaceNoise(rawValue)) notes.push(t.xray.inspector.whitespaceNote);
  if (rowFlag?.isDuplicate && rowFlag.duplicateOf !== null) {
    notes.push(t.xray.inspector.duplicateOfRow(rowFlag.duplicateOf + 1));
  }
  return notes.join(' · ');
}

export function XRayGrid({
  columns,
  rows,
  profile,
  t,
  initialFilter = 'all',
  initialColumnIndex = null,
  filterRequestVersion = 0,
}: XRayGridProps) {
  const [filter, setFilter] = useState<XRayRowFilter>(initialFilter);
  const [selectedCol, setSelectedCol] = useState<number | null>(initialColumnIndex);
  const [search, setSearch] = useState('');
  const [highlightEnabled, setHighlightEnabled] = useState(true);
  const [pageSize, setPageSize] = useState<number>(50);
  const [page, setPage] = useState<number>(1);
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>('asc');
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null);

  // Sync when user jumps from a ColumnProfiler card chip
  useEffect(() => {
    setFilter(initialFilter);
    setSelectedCol(initialColumnIndex);
    setPage(1);
    setSelectedCell(null);
  }, [initialFilter, initialColumnIndex, filterRequestVersion]);

  // Reset pagination & selection when dataset itself changes
  useEffect(() => {
    setPage(1);
    setSortCol(null);
    setSelectedCell(null);
  }, [rows, columns]);

  // Compute live filter pill counts respecting optional column focus
  const filterCounts = useMemo(() => {
    if (selectedCol === null) {
      return {
        all: profile.rowCount,
        issues: profile.totals.problematicRows,
        missing: profile.totals.rowsWithMissing,
        outlier: profile.totals.rowsWithOutliers,
        zeroNeg: profile.totals.rowsWithZerosOrNegatives,
        mismatch: profile.totals.rowsWithMismatch,
        duplicate: profile.totals.duplicates,
      };
    }

    let issues = 0;
    let missing = 0;
    let outlier = 0;
    let zeroNeg = 0;
    let mismatch = 0;
    for (let r = 0; r < rows.length; r++) {
      const flag = profile.rowFlags[r];
      if (!flag) continue;
      const kinds = flag.cells[selectedCol];
      if (!kinds || kinds.length === 0) continue;
      issues += 1;
      if (kinds.includes('missing')) missing += 1;
      if (kinds.includes('outlier')) outlier += 1;
      if (kinds.includes('zero') || kinds.includes('negative')) zeroNeg += 1;
      if (kinds.includes('type_mismatch')) mismatch += 1;
    }

    return {
      all: profile.rowCount,
      issues,
      missing,
      outlier,
      zeroNeg,
      mismatch,
      duplicate: profile.totals.duplicates,
    };
  }, [profile, rows.length, selectedCol]);

  // Filtered + optionally sorted original row indices
  const matchingRowIndices = useMemo(() => {
    const q = search.trim().toLowerCase();
    const indices: number[] = [];

    for (let r = 0; r < rows.length; r++) {
      const flag = profile.rowFlags[r] ?? null;
      if (!rowMatchesFilter(flag, filter, selectedCol)) continue;

      if (q) {
        const row = rows[r];
        let matched = false;
        if (selectedCol !== null) {
          matched = String(row[selectedCol] ?? '').toLowerCase().includes(q);
        } else {
          for (let c = 0; c < columns.length; c++) {
            if (String(row[c] ?? '').toLowerCase().includes(q)) {
              matched = true;
              break;
            }
          }
        }
        if (!matched) continue;
      }

      indices.push(r);
    }

    if (sortCol !== null) {
      const colProf = profile.columns[sortCol];
      const isNumericCol =
        colProf?.inferredType === 'numeric' || colProf?.inferredType === 'currency_numeric';
      const dir = sortDir === 'asc' ? 1 : -1;

      indices.sort((idxA, idxB) => {
        const rawA = rows[idxA]?.[sortCol] ?? '';
        const rawB = rows[idxB]?.[sortCol] ?? '';
        const missA = isMissingValue(rawA);
        const missB = isMissingValue(rawB);
        if (missA && missB) return idxA - idxB;
        if (missA) return 1; // Always sink missing values to bottom
        if (missB) return -1;

        if (isNumericCol) {
          const numA = parseNumericCell(rawA);
          const numB = parseNumericCell(rawB);
          if (numA === null && numB === null) return rawA.localeCompare(rawB) * dir;
          if (numA === null) return 1;
          if (numB === null) return -1;
          if (numA.value !== numB.value) return (numA.value - numB.value) * dir;
          return idxA - idxB;
        }

        const cmp = String(rawA)
          .trim()
          .localeCompare(String(rawB).trim(), undefined, { numeric: true, sensitivity: 'base' });
        return cmp !== 0 ? cmp * dir : idxA - idxB;
      });
    }

    return indices;
  }, [rows, columns.length, profile, filter, selectedCol, search, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(matchingRowIndices.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startOffset = (safePage - 1) * pageSize;
  const pageRowIndices = matchingRowIndices.slice(startOffset, startOffset + pageSize);

  const handleToggleSort = (colIdx: number) => {
    if (sortCol !== colIdx) {
      setSortCol(colIdx);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortCol(null);
    }
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilter('all');
    setSelectedCol(null);
    setSearch('');
    setSortCol(null);
    setPage(1);
  };

  const filterPills: Array<{
    id: XRayRowFilter;
    label: string;
    count: number;
    dot?: string;
    hideWhenZero?: boolean;
  }> = [
    { id: 'all', label: t.xray.filters.all, count: filterCounts.all },
    { id: 'issues', label: t.xray.filters.issues, count: filterCounts.issues, dot: 'bg-zinc-500' },
    { id: 'missing', label: t.xray.filters.missing, count: filterCounts.missing, dot: 'bg-rose-500' },
    { id: 'outlier', label: t.xray.filters.outlier, count: filterCounts.outlier, dot: 'bg-violet-500' },
    { id: 'zeroNeg', label: t.xray.filters.zeroNeg, count: filterCounts.zeroNeg, dot: 'bg-amber-500' },
    {
      id: 'mismatch',
      label: t.xray.filters.mismatch,
      count: filterCounts.mismatch,
      dot: 'bg-orange-500',
      hideWhenZero: true,
    },
    {
      id: 'duplicate',
      label: t.xray.filters.duplicate,
      count: filterCounts.duplicate,
      dot: 'bg-sky-500',
    },
  ];

  // Build selected cell inspector details
  const inspectorInfo = useMemo(() => {
    if (!selectedCell) return null;
    const { rowIndex, colIndex } = selectedCell;
    const row = rows[rowIndex];
    const colProf = profile.columns[colIndex];
    if (!row || !colProf) return null;

    const rawValue = String(row[colIndex] ?? '');
    const rowFlag = profile.rowFlags[rowIndex] ?? null;
    const issues = rowFlag?.cells[colIndex] || [];
    const whitespace = hasWhitespaceNoise(rawValue);
    return {
      rowNumber: rowIndex + 1,
      colName: colProf.name,
      colType: t.profiler.typeLabels[colProf.inferredType],
      rawValue,
      issues,
      whitespace,
      stats: colProf.stats,
      isDuplicate: Boolean(rowFlag?.isDuplicate),
      duplicateOf: rowFlag?.duplicateOf !== null && rowFlag?.duplicateOf !== undefined
        ? rowFlag.duplicateOf + 1
        : null,
    };
  }, [selectedCell, rows, profile, t]);

  return (
    <section className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {t.xray.sectionTitle}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">{t.xray.sectionSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setHighlightEnabled((v) => !v)}
          className={`inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            highlightEnabled
              ? 'border-teal-600/40 bg-teal-50/70 text-teal-800 dark:border-teal-500/40 dark:bg-teal-950/40 dark:text-teal-300'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
          }`}
        >
          {highlightEnabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          <span>{t.xray.highlightToggle}</span>
        </button>
      </div>

      {/* Filter Pills + Column Focus + Search Bar */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterPills
            .filter((pill) => !(pill.hideWhenZero && pill.count === 0 && filter !== pill.id))
            .map((pill) => {
              const active = filter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => {
                    setFilter(pill.id);
                    setPage(1);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent-ink)] bg-[var(--accent-ink)] text-[var(--accent-ink-fg)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {pill.dot && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-current opacity-80' : pill.dot}`}
                    />
                  )}
                  <span>{pill.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'opacity-80' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {pill.count.toLocaleString()}
                  </span>
                </button>
              );
            })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span className="hidden sm:inline">{t.xray.columnFilterLabel}:</span>
            <select
              value={selectedCol === null ? '__all__' : String(selectedCol)}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedCol(val === '__all__' ? null : Number(val));
                setPage(1);
              }}
              className="max-w-[180px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
            >
              <option value="__all__">{t.xray.allColumnsOption}</option>
              {columns.map((colName, idx) => (
                <option key={`${idx}-${colName}`} value={String(idx)}>
                  {colName}
                </option>
              ))}
            </select>
          </label>

          <div className="relative flex-1 sm:w-56 sm:flex-initial">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.xray.searchPlaceholder}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 pr-7 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-teal-600 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                aria-label={t.actions.clearSearch}
                className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Cell X-Ray Inspector Strip */}
      {inspectorInfo ? (
        <div className="studio-card flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              {t.xray.inspector.rowLabel} #{inspectorInfo.rowNumber} · {inspectorInfo.colName}
              <span className="ml-1.5 font-sans text-[11px] font-normal text-[var(--text-muted)]">
                ({inspectorInfo.colType})
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <span className="text-[11px] text-[var(--text-muted)]">
                {t.xray.inspector.rawValueLabel}:
              </span>
              <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-primary)] whitespace-pre">
                {inspectorInfo.rawValue === '' ? '""' : `"${inspectorInfo.rawValue}"`}
              </code>
            </span>

            <div className="flex flex-wrap items-center gap-1.5">
              {inspectorInfo.issues.length === 0 &&
              !inspectorInfo.whitespace &&
              !inspectorInfo.isDuplicate ? (
                <span className="text-emerald-700 dark:text-emerald-400">
                  {t.xray.inspector.cleanCell}
                </span>
              ) : (
                <>
                  {inspectorInfo.issues.map((kind) => {
                    const tone = getCellToneClasses(kind);
                    return (
                      <span
                        key={kind}
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${tone.badgeClass}`}
                      >
                        {getIssueBadgeText(kind, t)}
                      </span>
                    );
                  })}
                  {inspectorInfo.issues.includes('outlier') &&
                    inspectorInfo.stats?.lowerFence !== null &&
                    inspectorInfo.stats?.upperFence !== null &&
                    inspectorInfo.stats && (
                      <span className="font-mono text-[11px] text-violet-700 dark:text-violet-300">
                        {t.xray.inspector.iqrRangeNote(
                          formatStatNumber(inspectorInfo.stats.lowerFence),
                          formatStatNumber(inspectorInfo.stats.upperFence)
                        )}
                      </span>
                    )}
                  {inspectorInfo.whitespace && (
                    <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                      {t.xray.inspector.whitespaceNote}
                    </span>
                  )}
                  {inspectorInfo.isDuplicate && inspectorInfo.duplicateOf !== null && (
                    <span className="rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[11px] text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300">
                      {t.xray.inspector.duplicateOfRow(inspectorInfo.duplicateOf)}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSelectedCell(null)}
            aria-label={t.xray.inspector.closeAria}
            className="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <p className="text-[11px] text-[var(--text-muted)]">{t.xray.inspector.hintClickCell}</p>
      )}

      {/* Main Paginated X-Ray Table */}
      <div className="studio-card overflow-hidden">
        {pageRowIndices.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm text-[var(--text-secondary)]">{t.xray.emptyState}</p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-3 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            >
              {t.actions.clearSearch}
            </button>
          </div>
        ) : (
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 z-20 bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                <tr>
                  <th className="sticky left-0 z-30 w-16 border-r border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2.5 font-mono text-[11px] font-semibold text-[var(--text-muted)]">
                    #
                  </th>
                  {columns.map((colName, cIdx) => {
                    const colProf = profile.columns[cIdx];
                    const isSorted = sortCol === cIdx;
                    const isFocused = selectedCol === cIdx;
                    const colHasIssues =
                      colProf &&
                      colProf.missingCount +
                        colProf.outlierCount +
                        colProf.zeroCount +
                        colProf.negativeCount +
                        colProf.typeMismatchCount >
                        0;

                    return (
                      <th
                        key={`${cIdx}-${colName}`}
                        className={`border-r border-b border-[var(--border-subtle)] px-3 py-2 align-middle whitespace-nowrap last:border-r-0 ${
                          isFocused ? 'bg-teal-50/70 dark:bg-teal-950/40' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleSort(cIdx)}
                          title={
                            !isSorted
                              ? t.xray.sortAscTitle
                              : sortDir === 'asc'
                                ? t.xray.sortDescTitle
                                : t.xray.sortClearTitle
                          }
                          className="group inline-flex cursor-pointer items-center gap-1.5 text-left"
                        >
                          <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                            {colName}
                          </span>
                          {colProf && (
                            <span className="rounded bg-[var(--bg-surface)] px-1 py-0.5 font-mono text-[10px] font-normal text-[var(--text-muted)]">
                              {getShortTypeTag(colProf.inferredType)}
                            </span>
                          )}
                          {colHasIssues && (
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-500/80" />
                          )}
                          <span className="text-[var(--text-muted)] opacity-60 group-hover:opacity-100">
                            {!isSorted ? (
                              <ArrowUpDown className="h-3 w-3" />
                            ) : sortDir === 'asc' ? (
                              <ArrowUp className="h-3 w-3 text-teal-700 dark:text-teal-400" />
                            ) : (
                              <ArrowDown className="h-3 w-3 text-teal-700 dark:text-teal-400" />
                            )}
                          </span>
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--border-subtle)]">
                {pageRowIndices.map((origRowIdx) => {
                  const row = rows[origRowIdx];
                  const rowFlag = profile.rowFlags[origRowIdx] ?? null;
                  const isDup = Boolean(rowFlag?.isDuplicate);

                  return (
                    <tr
                      key={origRowIdx}
                      className={`transition-colors hover:bg-[var(--bg-subtle)]/55 ${
                        highlightEnabled && isDup
                          ? 'bg-sky-50/35 dark:bg-sky-950/15'
                          : ''
                      }`}
                    >
                      {/* Sticky Row Index + Duplicate Pill */}
                      <td
                        title={
                          isDup && rowFlag?.duplicateOf !== null && rowFlag?.duplicateOf !== undefined
                            ? t.xray.inspector.duplicateOfRow(rowFlag.duplicateOf + 1)
                            : undefined
                        }
                        className={`sticky left-0 z-10 border-r border-[var(--border-subtle)] px-3 py-2 font-mono text-[11px] whitespace-nowrap tabular-nums ${
                          highlightEnabled && isDup
                            ? 'border-l-2 border-l-sky-500 bg-sky-50/95 text-sky-900 dark:bg-[#17232C] dark:text-sky-300'
                            : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span>{origRowIdx + 1}</span>
                          {highlightEnabled && isDup && (
                            <span className="rounded border border-sky-200 bg-sky-100 px-1 py-0.5 text-[9px] font-semibold leading-none text-sky-800 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-300">
                              {t.xray.badges.duplicate}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Data Cells */}
                      {columns.map((_, cIdx) => {
                        const rawVal = String(row[cIdx] ?? '');
                        const issues = rowFlag?.cells[cIdx] || [];
                        const primary = pickPrimaryIssue(issues);
                        const tone = highlightEnabled
                          ? getCellToneClasses(primary)
                          : { cellBg: '', badgeClass: '' };
                        const isSelected =
                          selectedCell?.rowIndex === origRowIdx && selectedCell?.colIndex === cIdx;
                        const isFocusedCol = selectedCol === cIdx;
                        const colProf = profile.columns[cIdx];
                        const whitespace = highlightEnabled && hasWhitespaceNoise(rawVal);
                        const tooltip = buildCellTooltip(rawVal, issues, colProf, rowFlag, t);

                        return (
                          <td
                            key={cIdx}
                            onClick={() => setSelectedCell({ rowIndex: origRowIdx, colIndex: cIdx })}
                            title={tooltip || undefined}
                            className={`max-w-[260px] cursor-pointer border-r border-[var(--border-subtle)] px-3 py-2 font-mono text-xs whitespace-nowrap last:border-r-0 ${
                              tone.cellBg
                            } ${
                              !tone.cellBg && isFocusedCol
                                ? 'bg-teal-50/25 dark:bg-teal-950/15'
                                : ''
                            } ${
                              isSelected
                                ? 'ring-2 ring-teal-600 ring-inset dark:ring-teal-400'
                                : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`truncate tabular-nums ${
                                  primary === 'missing'
                                    ? 'italic text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                } ${
                                  whitespace
                                    ? 'underline decoration-zinc-400 decoration-dotted underline-offset-4'
                                    : ''
                                }`}
                              >
                                {rawVal === '' ? t.xray.badges.emptyBlank : rawVal}
                              </span>

                              {highlightEnabled && primary && (
                                <span
                                  className={`shrink-0 rounded border px-1 py-0.5 text-[9px] font-semibold leading-none tracking-wide ${tone.badgeClass}`}
                                >
                                  {getIssueBadgeText(primary, t)}
                                </span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-4 py-2.5 text-xs">
          <span className="font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
            {matchingRowIndices.length === 0
              ? t.xray.pagination.showing(0, 0, 0, rows.length)
              : t.xray.pagination.showing(
                  startOffset + 1,
                  Math.min(startOffset + pageSize, matchingRowIndices.length),
                  matchingRowIndices.length,
                  rows.length
                )}
          </span>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
              <span>{t.xray.rowsPerPageLabel}:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px] text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
              >
                {PAGE_SIZES.map((sz) => (
                  <option key={sz} value={sz}>
                    {sz}
                  </option>
                ))}
              </select>
            </label>

            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage(1)}
                aria-label="First page"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronsLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label={t.xray.pagination.prev}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>

              <span className="px-2 font-mono text-[11px] text-[var(--text-primary)] tabular-nums">
                {t.xray.pagination.pageOf(safePage, totalPages)}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label={t.xray.pagination.next}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(totalPages)}
                aria-label="Last page"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronsRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
