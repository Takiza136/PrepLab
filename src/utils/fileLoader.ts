import readXlsxFile, { readSheetNames } from 'read-excel-file';
import { normalizeHeaders, parseCsv } from '../../lib/csv.mjs';
import type { SampleDatasetMeta } from '../../lib/samples.d.mts';

export type DatasetSourceKind = 'upload' | 'sample';
export type DatasetFileFormat = 'csv' | 'tsv' | 'xlsx';

export interface LoadedDataset {
  id: string;
  fileName: string;
  fileSize: number;
  source: DatasetSourceKind;
  sampleId?: string;
  format: DatasetFileFormat;
  delimiter: string;
  sheetNames: string[];
  activeSheet: string | null;
  columns: string[];
  rows: string[][];
  sourceFile?: File;
}

export type FileLoadErrorCode =
  | 'unsupportedFormat'
  | 'legacyXls'
  | 'fileTooLarge'
  | 'emptyDataset'
  | 'parseFailed';

export class FileLoadError extends Error {
  code: FileLoadErrorCode;

  constructor(code: FileLoadErrorCode, detail?: string) {
    super(detail || code);
    this.name = 'FileLoadError';
    this.code = code;
  }
}

const MAX_FILE_BYTES = 35 * 1024 * 1024; // 35 MB client-side safety limit

function formatExcelCell(cell: unknown): string {
  if (cell === null || cell === undefined) return '';
  if (cell instanceof Date && !Number.isNaN(cell.getTime())) {
    const y = cell.getUTCFullYear();
    const m = String(cell.getUTCMonth() + 1).padStart(2, '0');
    const d = String(cell.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(cell);
}

function makeDatasetId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function loadSampleDataset(sample: SampleDatasetMeta): LoadedDataset {
  const parsed = parseCsv(sample.csv);
  return {
    id: makeDatasetId(sample.id),
    fileName: sample.fileName,
    fileSize: new Blob([sample.csv]).size,
    source: 'sample',
    sampleId: sample.id,
    format: 'csv',
    delimiter: parsed.delimiter,
    sheetNames: [],
    activeSheet: null,
    columns: parsed.columns,
    rows: parsed.rows,
  };
}

export async function loadExcelSheet(
  file: File,
  sheetNames: string[],
  sheetName: string
): Promise<LoadedDataset> {
  try {
    const rawRows = await readXlsxFile(file, {
      sheet: sheetName,
      trim: false,
    });

    const matrix = rawRows.map((row) => row.map((cell) => formatExcelCell(cell)));
    while (matrix.length > 0 && matrix[matrix.length - 1].every((c) => c.trim() === '')) {
      matrix.pop();
    }

    if (matrix.length === 0) {
      throw new FileLoadError('emptyDataset');
    }

    const rawHeaders = matrix[0];
    const maxWidth = matrix.reduce((max, r) => Math.max(max, r.length), rawHeaders.length);
    const paddedHeaders = Array.from({ length: maxWidth }, (_, idx) => rawHeaders[idx] ?? '');
    const columns = normalizeHeaders(paddedHeaders);
    const rows = matrix.slice(1).map((r) =>
      Array.from({ length: columns.length }, (_, idx) => r[idx] ?? '')
    );

    if (columns.length === 0 || rows.length === 0) {
      throw new FileLoadError('emptyDataset');
    }

    return {
      id: makeDatasetId('xlsx'),
      fileName: file.name,
      fileSize: file.size,
      source: 'upload',
      format: 'xlsx',
      delimiter: ',',
      sheetNames,
      activeSheet: sheetName,
      columns,
      rows,
      sourceFile: file,
    };
  } catch (err) {
    if (err instanceof FileLoadError) throw err;
    throw new FileLoadError('parseFailed', err instanceof Error ? err.message : undefined);
  }
}

export async function loadFileDataset(file: File): Promise<LoadedDataset> {
  if (file.size > MAX_FILE_BYTES) {
    throw new FileLoadError('fileTooLarge');
  }

  const lower = file.name.toLowerCase();

  if (lower.endsWith('.xls')) {
    throw new FileLoadError('legacyXls');
  }

  if (lower.endsWith('.xlsx')) {
    try {
      const sheetNames = await readSheetNames(file);
      if (!sheetNames || sheetNames.length === 0) {
        throw new FileLoadError('emptyDataset');
      }
      return await loadExcelSheet(file, sheetNames, sheetNames[0]);
    } catch (err) {
      if (err instanceof FileLoadError) throw err;
      throw new FileLoadError('parseFailed', err instanceof Error ? err.message : undefined);
    }
  }

  if (lower.endsWith('.csv') || lower.endsWith('.tsv') || lower.endsWith('.txt')) {
    try {
      const text = await file.text();
      const forcedDelimiter = lower.endsWith('.tsv') ? '\t' : undefined;
      const parsed = parseCsv(text, forcedDelimiter ? { delimiter: forcedDelimiter } : {});
      if (parsed.columns.length === 0 || parsed.rows.length === 0) {
        throw new FileLoadError('emptyDataset');
      }
      return {
        id: makeDatasetId('csv'),
        fileName: file.name,
        fileSize: file.size,
        source: 'upload',
        format: lower.endsWith('.tsv') ? 'tsv' : 'csv',
        delimiter: parsed.delimiter,
        sheetNames: [],
        activeSheet: null,
        columns: parsed.columns,
        rows: parsed.rows,
      };
    } catch (err) {
      if (err instanceof FileLoadError) throw err;
      throw new FileLoadError('parseFailed', err instanceof Error ? err.message : undefined);
    }
  }

  throw new FileLoadError('unsupportedFormat');
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
