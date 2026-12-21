/**
 * PrepLab Immutable Preprocessing Pipeline Engine (Zero-Dependency ES Module)
 * Executes an ordered list of toggleable, undoable data cleaning & ML preprocessing steps
 * deterministically from the raw dataset and computes Before -> After profile comparisons.
 */

import {
  computeQuantile,
  isMissingValue,
  parseDateToIso,
  parseNumericCell,
  profileDataset,
} from './profiler.mjs';

function formatNumberClean(num) {
  if (!Number.isFinite(num)) return '';
  if (Number.isInteger(num)) return String(num);
  return String(Number(num.toFixed(4)));
}

function toTitleCase(str) {
  return str
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Normalize Indonesian phone numbers (0812-3456-7890, 62 812..., +62812...) -> +6281234567890.
 */
export function normalizeIndonesianPhone(raw) {
  if (isMissingValue(raw)) return String(raw ?? '');
  const trimmed = String(raw).trim();
  const digits = trimmed.replace(/[^\d+]/g, '');
  if (/^\+628\d{7,12}$/.test(digits)) return digits;
  if (/^628\d{7,12}$/.test(digits)) return `+${digits}`;
  if (/^08\d{7,12}$/.test(digits)) return `+62${digits.slice(1)}`;
  if (/^8\d{7,12}$/.test(digits)) return `+62${digits}`;
  return trimmed;
}

function resolveTargetColIndices(columns, columnParam) {
  if (!columnParam || columnParam === '__all__') {
    return columns.map((_, idx) => idx);
  }
  const idx = columns.indexOf(columnParam);
  return idx >= 0 ? [idx] : [];
}

function computeColumnStats(rows, cIdx) {
  const nums = [];
  const freq = new Map();
  for (const row of rows) {
    const raw = row[cIdx];
    if (isMissingValue(raw)) continue;
    const trimmed = String(raw).trim();
    freq.set(trimmed, (freq.get(trimmed) || 0) + 1);
    const parsed = parseNumericCell(raw);
    if (parsed !== null) nums.push(parsed.value);
  }
  const sorted = [...nums].sort((a, b) => a - b);
  const mean = nums.length > 0 ? nums.reduce((s, v) => s + v, 0) / nums.length : null;
  const median = computeQuantile(sorted, 0.5);
  const q1 = computeQuantile(sorted, 0.25);
  const q3 = computeQuantile(sorted, 0.75);
  const iqr = q1 !== null && q3 !== null ? q3 - q1 : 0;
  const variance =
    nums.length > 1 ? nums.reduce((s, v) => s + (v - mean) ** 2, 0) / nums.length : 0;
  const std = Math.sqrt(variance);

  let mode = '';
  let maxFreq = 0;
  for (const [val, cnt] of freq.entries()) {
    if (cnt > maxFreq) {
      maxFreq = cnt;
      mode = val;
    }
  }

  return {
    nums,
    sorted,
    min: sorted[0] ?? null,
    max: sorted[sorted.length - 1] ?? null,
    mean,
    median,
    q1,
    q3,
    iqr,
    std,
    mode,
  };
}

function uniqueColumnName(columns, desired) {
  if (!columns.includes(desired)) return desired;
  let i = 2;
  while (columns.includes(`${desired}_${i}`)) i += 1;
  return `${desired}_${i}`;
}

/**
 * Apply a single preprocessing step immutably on { columns, rows }.
 */
export function applyStep(dataset, step) {
  let columns = [...dataset.columns];
  let rows = dataset.rows.map((r) => [...r]);
  const params = step?.params || {};

  let affectedCells = 0;
  let removedRows = 0;
  let addedColumns = 0;
  let removedColumns = 0;

  switch (step.type) {
    case 'drop_duplicates': {
      const subsetCols =
        Array.isArray(params.columns) && params.columns.length > 0
          ? params.columns.map((name) => columns.indexOf(name)).filter((idx) => idx >= 0)
          : columns.map((_, idx) => idx);

      if (subsetCols.length > 0) {
        const seen = new Set();
        const kept = [];
        for (const row of rows) {
          const fp = subsetCols.map((cIdx) => String(row[cIdx] ?? '').trim()).join('\u001F');
          if (seen.has(fp)) {
            removedRows += 1;
          } else {
            seen.add(fp);
            kept.push(row);
          }
        }
        rows = kept;
      }
      break;
    }

    case 'handle_missing': {
      const targetIndices = resolveTargetColIndices(columns, params.column || '__all__');
      const strategy = params.strategy || 'drop_rows';

      if (strategy === 'drop_rows') {
        const kept = [];
        for (const row of rows) {
          const hasMissing = targetIndices.some((cIdx) => isMissingValue(row[cIdx]));
          if (hasMissing) {
            removedRows += 1;
          } else {
            kept.push(row);
          }
        }
        rows = kept;
      } else {
        for (const cIdx of targetIndices) {
          const stats = computeColumnStats(rows, cIdx);
          let fillVal = null;
          if (strategy === 'fill_mean' && stats.mean !== null) {
            fillVal = formatNumberClean(stats.mean);
          } else if (strategy === 'fill_median' && stats.median !== null) {
            fillVal = formatNumberClean(stats.median);
          } else if (strategy === 'fill_mode' && stats.mode !== '') {
            fillVal = stats.mode;
          } else if (strategy === 'fill_custom') {
            fillVal = String(params.customValue ?? 'Unknown');
          }

          if (fillVal === null) continue;
          for (const row of rows) {
            if (isMissingValue(row[cIdx])) {
              row[cIdx] = fillVal;
              affectedCells += 1;
            }
          }
        }
      }
      break;
    }

    case 'handle_outliers': {
      const cIdx = columns.indexOf(params.column);
      if (cIdx < 0) break;
      const factor = Number(params.factor) > 0 ? Number(params.factor) : 1.5;
      const strategy = params.strategy || 'cap_iqr';
      const stats = computeColumnStats(rows, cIdx);

      if (stats.sorted.length < 6 || stats.iqr <= 0) break;
      const lower = stats.q1 - factor * stats.iqr;
      const upper = stats.q3 + factor * stats.iqr;

      if (strategy === 'flag_column') {
        const flagColName = uniqueColumnName(columns, `${columns[cIdx]}_is_outlier`);
        columns.push(flagColName);
        addedColumns = 1;
        for (const row of rows) {
          const parsed = parseNumericCell(row[cIdx]);
          const isOut = parsed !== null && (parsed.value < lower || parsed.value > upper);
          row.push(isOut ? 'true' : 'false');
          if (isOut) affectedCells += 1;
        }
      } else if (strategy === 'cap_iqr') {
        for (const row of rows) {
          const parsed = parseNumericCell(row[cIdx]);
          if (parsed === null) continue;
          if (parsed.value < lower) {
            row[cIdx] = formatNumberClean(lower);
            affectedCells += 1;
          } else if (parsed.value > upper) {
            row[cIdx] = formatNumberClean(upper);
            affectedCells += 1;
          }
        }
      } else if (strategy === 'drop_rows') {
        const kept = [];
        for (const row of rows) {
          const parsed = parseNumericCell(row[cIdx]);
          if (parsed !== null && (parsed.value < lower || parsed.value > upper)) {
            removedRows += 1;
          } else {
            kept.push(row);
          }
        }
        rows = kept;
      }
      break;
    }

    case 'handle_zeros_negatives': {
      const cIdx = columns.indexOf(params.column);
      if (cIdx < 0) break;
      const strategy = params.strategy || 'abs_negative';

      if (strategy === 'abs_negative') {
        for (const row of rows) {
          const parsed = parseNumericCell(row[cIdx]);
          if (parsed !== null && parsed.value < 0) {
            row[cIdx] = formatNumberClean(Math.abs(parsed.value));
            affectedCells += 1;
          }
        }
      } else if (strategy === 'replace_zero_median') {
        const nonZeroNums = rows
          .map((r) => parseNumericCell(r[cIdx]))
          .filter((p) => p !== null && p.value !== 0)
          .map((p) => p.value)
          .sort((a, b) => a - b);
        const median = computeQuantile(nonZeroNums, 0.5);
        if (median !== null) {
          const medStr = formatNumberClean(median);
          for (const row of rows) {
            const parsed = parseNumericCell(row[cIdx]);
            if (parsed !== null && parsed.value === 0) {
              row[cIdx] = medStr;
              affectedCells += 1;
            }
          }
        }
      } else if (strategy === 'replace_zero_null') {
        for (const row of rows) {
          const parsed = parseNumericCell(row[cIdx]);
          if (parsed !== null && parsed.value === 0) {
            row[cIdx] = '';
            affectedCells += 1;
          }
        }
      } else if (strategy === 'drop_negative_rows') {
        const kept = [];
        for (const row of rows) {
          const parsed = parseNumericCell(row[cIdx]);
          if (parsed !== null && parsed.value < 0) {
            removedRows += 1;
          } else {
            kept.push(row);
          }
        }
        rows = kept;
      } else if (strategy === 'drop_zero_rows') {
        const kept = [];
        for (const row of rows) {
          const parsed = parseNumericCell(row[cIdx]);
          if (parsed !== null && parsed.value === 0) {
            removedRows += 1;
          } else {
            kept.push(row);
          }
        }
        rows = kept;
      }
      break;
    }

    case 'clean_text_types': {
      const targetIndices = resolveTargetColIndices(columns, params.column || '__all__');
      const op = params.operation || 'trim_whitespace';

      for (const cIdx of targetIndices) {
        for (const row of rows) {
          const raw = String(row[cIdx] ?? '');
          if (isMissingValue(raw)) continue;

          let next = raw;
          if (op === 'trim_whitespace') {
            next = raw.trim().replace(/\s{2,}/g, ' ');
          } else if (op === 'parse_currency_numeric') {
            const parsed = parseNumericCell(raw);
            if (parsed !== null) next = formatNumberClean(parsed.value);
          } else if (op === 'standardize_date_iso') {
            const iso = parseDateToIso(raw);
            if (iso !== null) next = iso;
          } else if (op === 'lowercase') {
            next = raw.trim().toLowerCase();
          } else if (op === 'uppercase') {
            next = raw.trim().toUpperCase();
          } else if (op === 'title_case') {
            next = toTitleCase(raw.trim().replace(/\s{2,}/g, ' '));
          } else if (op === 'normalize_phone_id') {
            next = normalizeIndonesianPhone(raw);
          }

          if (next !== raw) {
            row[cIdx] = next;
            affectedCells += 1;
          }
        }
      }
      break;
    }

    case 'drop_columns': {
      const dropSet = new Set(Array.isArray(params.columns) ? params.columns : []);
      const keepIndices = columns
        .map((name, idx) => (dropSet.has(name) ? -1 : idx))
        .filter((idx) => idx >= 0);

      removedColumns = columns.length - keepIndices.length;
      if (removedColumns > 0 && keepIndices.length > 0) {
        columns = keepIndices.map((idx) => columns[idx]);
        rows = rows.map((row) => keepIndices.map((idx) => row[idx]));
      }
      break;
    }

    case 'scale_numeric': {
      const cIdx = columns.indexOf(params.column);
      if (cIdx < 0) break;
      const method = params.method || 'minmax';
      const stats = computeColumnStats(rows, cIdx);
      if (stats.nums.length === 0) break;

      for (const row of rows) {
        const parsed = parseNumericCell(row[cIdx]);
        if (parsed === null) continue;
        let scaled = 0;
        if (method === 'minmax') {
          const span = stats.max - stats.min;
          scaled = span === 0 ? 0 : (parsed.value - stats.min) / span;
        } else if (method === 'zscore') {
          scaled = stats.std === 0 ? 0 : (parsed.value - stats.mean) / stats.std;
        }
        row[cIdx] = formatNumberClean(scaled);
        affectedCells += 1;
      }
      break;
    }

    case 'encode_categorical': {
      const cIdx = columns.indexOf(params.column);
      if (cIdx < 0) break;
      const method = params.method || 'label';
      const maxCategories = Math.max(2, Number(params.maxCategories) || 12);

      const uniqueVals = Array.from(
        new Set(
          rows
            .map((r) => r[cIdx])
            .filter((v) => !isMissingValue(v))
            .map((v) => String(v).trim())
        )
      ).sort((a, b) => a.localeCompare(b));

      if (uniqueVals.length === 0) break;

      if (method === 'label') {
        const map = new Map(uniqueVals.map((val, i) => [val, String(i)]));
        for (const row of rows) {
          if (isMissingValue(row[cIdx])) continue;
          const mapped = map.get(String(row[cIdx]).trim());
          if (mapped !== undefined) {
            row[cIdx] = mapped;
            affectedCells += 1;
          }
        }
      } else if (method === 'onehot') {
        const capped = uniqueVals.slice(0, maxCategories);
        const colName = columns[cIdx];
        const newColNames = capped.map((val) => {
          const slug = val
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '_')
            .replace(/^_|_$/g, '') || 'val';
          return uniqueColumnName(columns, `${colName}_${slug}`);
        });

        columns.push(...newColNames);
        addedColumns = newColNames.length;
        for (const row of rows) {
          const trimmed = isMissingValue(row[cIdx]) ? null : String(row[cIdx]).trim();
          for (const catVal of capped) {
            row.push(trimmed === catVal ? '1' : '0');
          }
          affectedCells += 1;
        }
      }
      break;
    }

    default:
      break;
  }

  return {
    columns,
    rows,
    summary: {
      id: step.id,
      type: step.type,
      affectedCells,
      removedRows,
      addedColumns,
      removedColumns,
    },
  };
}

/**
 * Run an entire pipeline recipe deterministically from rawDataset and return before/after profiles.
 */
export function runPipeline(rawDataset, steps = [], options = {}) {
  const beforeProfile = options.beforeProfile || profileDataset(rawDataset);
  let current = {
    columns: [...rawDataset.columns],
    rows: rawDataset.rows.map((r) => [...r]),
  };

  const stepResults = [];
  for (const step of steps) {
    if (step.enabled === false) {
      stepResults.push({
        id: step.id,
        type: step.type,
        skipped: true,
        affectedCells: 0,
        removedRows: 0,
        addedColumns: 0,
        removedColumns: 0,
      });
      continue;
    }

    const res = applyStep(current, step);
    current = { columns: res.columns, rows: res.rows };
    stepResults.push({ ...res.summary, skipped: false });
  }

  const hasEnabledSteps = steps.some((s) => s.enabled !== false);
  const afterProfile = hasEnabledSteps ? profileDataset(current) : beforeProfile;

  return {
    columns: current.columns,
    rows: current.rows,
    stepResults,
    beforeProfile,
    afterProfile,
  };
}
