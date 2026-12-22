export type CellIssueKind = 'missing' | 'zero' | 'negative' | 'outlier' | 'type_mismatch';

export type InferredColumnType =
  | 'numeric'
  | 'currency_numeric'
  | 'date'
  | 'categorical'
  | 'text'
  | 'empty';

export interface RawDataset {
  columns: string[];
  rows: string[][];
}

export interface NumericColumnStats {
  min: number | null;
  q1: number | null;
  median: number | null;
  mean: number | null;
  q3: number | null;
  max: number | null;
  std: number;
  iqr: number;
  lowerFence: number | null;
  upperFence: number | null;
}

export interface TopValueEntry {
  value: string;
  count: number;
}

export interface ColumnProfile {
  index: number;
  name: string;
  inferredType: InferredColumnType;
  missingCount: number;
  missingPercent: number;
  uniqueCount: number;
  zeroCount: number;
  negativeCount: number;
  outlierCount: number;
  typeMismatchCount: number;
  whitespaceCount: number;
  formattedNumericCount: number;
  stats: NumericColumnStats | null;
  topValues: TopValueEntry[];
}

export interface RowFlag {
  cells: Record<number, CellIssueKind[]>;
  isDuplicate: boolean;
  duplicateOf: number | null;
}

export interface DatasetProfile {
  rowCount: number;
  colCount: number;
  totalCells: number;
  healthScore: number;
  penalties: {
    missing: number;
    duplicates: number;
    outliers: number;
    typeMismatch: number;
    zeroOrNegative: number;
    whitespace: number;
  };
  totals: {
    missing: number;
    zeros: number;
    negatives: number;
    outliers: number;
    typeMismatches: number;
    whitespace: number;
    duplicates: number;
    problematicRows: number;
    rowsWithMissing: number;
    rowsWithOutliers: number;
    rowsWithZerosOrNegatives: number;
    rowsWithMismatch: number;
  };
  duplicateRowIndices: number[];
  columns: ColumnProfile[];
  rowFlags: Array<RowFlag | null>;
}

export function isMissingValue(value: unknown): boolean;
export function parseNumericCell(value: unknown): { value: number; formatted: boolean } | null;
export function parseDateToIso(value: unknown, preferDayFirst?: boolean): string | null;
export function computeQuantile(sortedAsc: number[], p: number): number | null;
export function profileDataset(
  dataset: RawDataset,
  options?: { iqrFactor?: number }
): DatasetProfile;
