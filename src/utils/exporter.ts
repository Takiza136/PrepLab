import type { Row } from 'write-excel-file/browser';
import { stringifyCsv } from '../../lib/csv.mjs';
import type { DatasetProfile } from '../../lib/profiler.d.mts';
import type { PipelineStep } from '../../lib/preprocessor.d.mts';

export function buildCleanedBaseName(fileName: string): string {
  const stem = String(fileName || 'dataset')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `cleaned_${stem || 'dataset'}`;
}

export function downloadTextFile(
  content: string,
  fileName: string,
  mimeType = 'text/plain;charset=utf-8'
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCleanCsv(options: {
  columns: string[];
  rows: string[][];
  fileName: string;
  delimiter: string;
  bom: boolean;
}): void {
  const { columns, rows, fileName, delimiter, bom } = options;
  const csv = stringifyCsv(columns, rows, { delimiter, bom });
  const ext = delimiter === '\t' ? 'tsv' : 'csv';
  const outName = `${buildCleanedBaseName(fileName)}.${ext}`;
  const mime =
    delimiter === '\t' ? 'text/tab-separated-values;charset=utf-8' : 'text/csv;charset=utf-8';
  downloadTextFile(csv, outName, mime);
}

const PURE_NUMBER_REGEX = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;

export async function downloadCleanXlsx(options: {
  columns: string[];
  rows: string[][];
  fileName: string;
}): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  const { columns, rows, fileName } = options;
  const outName = `${buildCleanedBaseName(fileName)}.xlsx`;

  const headerRow: Row = columns.map((col) => ({
    value: col,
    fontWeight: 'bold',
  }));

  const bodyRows: Row[] = rows.map((row) =>
    columns.map((_, cIdx) => {
      const raw = String(row[cIdx] ?? '');
      const trimmed = raw.trim();
      if (trimmed !== '' && PURE_NUMBER_REGEX.test(trimmed)) {
        const num = Number(trimmed);
        if (Number.isFinite(num) && Math.abs(num) <= Number.MAX_SAFE_INTEGER) {
          return { type: Number, value: num };
        }
      }
      return { type: String, value: raw };
    })
  );

  // Estimate readable column widths clamped cleanly between 10 and 40 chars
  const sampleSlice = rows.slice(0, 120);
  const colSpecs = columns.map((col, cIdx) => {
    let maxLen = col.length + 2;
    for (const r of sampleSlice) {
      const len = String(r[cIdx] ?? '').length;
      if (len > maxLen) maxLen = len;
    }
    return { width: Math.max(10, Math.min(40, maxLen + 2)) };
  });

  await writeXlsxFile([headerRow, ...bodyRows], {
    columns: colSpecs,
    sheet: 'Cleaned_Data',
  }).toFile(outName);
}

export function downloadRecipeJson(options: {
  fileName: string;
  delimiter: string;
  steps: PipelineStep[];
  beforeProfile: DatasetProfile;
  afterProfile: DatasetProfile;
}): void {
  const { fileName, delimiter, steps, beforeProfile, afterProfile } = options;
  const payload = {
    tool: 'PrepLab',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    sourceFile: fileName,
    delimiter,
    summary: {
      before: {
        healthScore: beforeProfile.healthScore,
        rows: beforeProfile.rowCount,
        columns: beforeProfile.colCount,
        totals: beforeProfile.totals,
      },
      after: {
        healthScore: afterProfile.healthScore,
        rows: afterProfile.rowCount,
        columns: afterProfile.colCount,
        totals: afterProfile.totals,
      },
    },
    steps,
  };
  const outName = `${buildCleanedBaseName(fileName)}_recipe.json`;
  downloadTextFile(JSON.stringify(payload, null, 2) + '\n', outName, 'application/json;charset=utf-8');
}
