/**
 * PrepLab Dataset X-Ray Profiler (Zero-Dependency ES Module)
 * Performs type inference, missing/zero/negative/duplicate detection,
 * exact quartile + IQR 1.5x statistical outlier flagging, and Health Score (0-100).
 */

const MISSING_TOKENS = new Set([
  '',
  'null',
  'na',
  'n/a',
  'nan',
  'none',
  'nil',
  'undefined',
  '-',
  '--',
  '?',
  '#n/a',
  '#na',
  '#ref!',
  '#value!',
]);

const MONTH_MAP = {
  jan: 1, january: 1, januari: 1,
  feb: 2, february: 2, februari: 2,
  mar: 3, march: 3, maret: 3,
  apr: 4, april: 4,
  may: 5, mei: 5,
  jun: 6, june: 6, juni: 6,
  jul: 7, july: 7, juli: 7,
  aug: 8, august: 8, agustus: 8, agu: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10, oktober: 10, okt: 10,
  nov: 11, november: 11,
  dec: 12, december: 12, desember: 12, des: 12,
};

/**
 * Determine whether a cell value represents a missing / null token.
 */
export function isMissingValue(value) {
  if (value === null || value === undefined) return true;
  const trimmed = String(value).trim().toLowerCase();
  return MISSING_TOKENS.has(trimmed);
}

/**
 * Parse a cell into a finite numeric value.
 * Handles plain numbers, US comma-thousands ($1,250.50), Indonesian Rupiah (Rp 150.000,50),
 * percentages (15%), and accounting negatives (($250.00) -> -250).
 */
export function parseNumericCell(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? { value, formatted: false } : null;
  }
  if (isMissingValue(value)) return null;

  const raw = String(value).trim();
  // Reject strings that clearly look like ISO dates, slash dates, or phone numbers with leading 0
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(raw)) return null;
  if (/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(raw)) return null;
  if (/^(\+?62|0)8[\d\s-]{7,}$/.test(raw)) return null;

  let working = raw;
  let isNegativeAccounting = false;
  let formatted = false;

  // Accounting parentheses: ($120.50) -> -120.50
  if (/^\(.+\)$/.test(working)) {
    isNegativeAccounting = true;
    formatted = true;
    working = working.slice(1, -1).trim();
  }

  // Detect and strip currency symbols (Rp, IDR, $, USD, EUR, £, ¥) or trailing %
  const hasRupiah = /^rp\.?\s*/i.test(working) || /^idr\s*/i.test(working);
  if (hasRupiah) {
    formatted = true;
    working = working.replace(/^(rp\.?|idr)\s*/i, '').trim();
  } else if (/^[\$€£¥]|^(usd|eur|sgd)\s*/i.test(working)) {
    formatted = true;
    working = working.replace(/^([\$€£¥]|usd|eur|sgd)\s*/i, '').trim();
  }

  if (working.endsWith('%')) {
    formatted = true;
    working = working.slice(0, -1).trim();
  }

  // Remove internal spaces between currency/digits
  if (/\s/.test(working)) {
    working = working.replace(/\s+/g, '');
    formatted = true;
  }

  if (!working || !/^[-+]?[\d.,]+$/.test(working)) return null;

  // Distinguish thousand separators vs decimal separators reliably
  let normalized = working;
  const hasDot = working.includes('.');
  const hasComma = working.includes(',');

  if (hasDot && hasComma) {
    formatted = true;
    const lastDot = working.lastIndexOf('.');
    const lastComma = working.lastIndexOf(',');
    if (lastComma > lastDot) {
      // Indonesian / European format: 1.250.000,50
      normalized = working.replace(/\./g, '').replace(',', '.');
    } else {
      // US / Kaggle format: 1,250,000.50
      normalized = working.replace(/,/g, '');
    }
  } else if (hasComma && !hasDot) {
    formatted = true;
    if (/^[-+]?\d{1,3}(,\d{3})+$/.test(working)) {
      // US thousands: 1,250 or 1,250,000
      normalized = working.replace(/,/g, '');
    } else if (/^[-+]?\d+,\d{1,2}$/.test(working)) {
      // Decimal comma: 45,5 or 12,75
      normalized = working.replace(',', '.');
    } else {
      return null;
    }
  } else if (hasDot && !hasComma) {
    if (hasRupiah && /^[-+]?\d{1,3}(\.\d{3})+$/.test(working)) {
      // Rp 150.000 or Rp 1.250.000
      normalized = working.replace(/\./g, '');
      formatted = true;
    } else if (/^[-+]?\d{1,3}(\.\d{3}){2,}$/.test(working)) {
      // Multiple dots like 1.250.000 (clearly thousands separator)
      normalized = working.replace(/\./g, '');
      formatted = true;
    }
  }

  const num = Number(normalized);
  if (!Number.isFinite(num)) return null;
  const finalVal = isNegativeAccounting ? -Math.abs(num) : num;
  return { value: finalVal, formatted };
}

function makeValidIsoDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Parse diverse date formats into YYYY-MM-DD (returns null if not a valid date).
 */
export function parseDateToIso(value, preferDayFirst = true) {
  if (isMissingValue(value)) return null;
  const raw = String(value).trim();

  // 1. YYYY-MM-DD or YYYY/MM/DD (with optional time suffix)
  let match = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (match) {
    return makeValidIsoDate(Number(match[1]), Number(match[2]), Number(match[3]));
  }

  // 2. DD/MM/YYYY, MM/DD/YYYY, DD-MM-YYYY, DD.MM.YYYY
  match = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (match) {
    const a = Number(match[1]);
    const b = Number(match[2]);
    const y = Number(match[3]);
    if (a > 12 && b <= 12) return makeValidIsoDate(y, b, a); // DD/MM/YYYY
    if (b > 12 && a <= 12) return makeValidIsoDate(y, a, b); // MM/DD/YYYY
    return preferDayFirst ? makeValidIsoDate(y, b, a) : makeValidIsoDate(y, a, b);
  }

  // 3. "14 Dec 2026" or "14 Desember 2026"
  match = raw.match(/^(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})$/);
  if (match) {
    const m = MONTH_MAP[match[2].toLowerCase()];
    if (m) return makeValidIsoDate(Number(match[3]), m, Number(match[1]));
  }

  // 4. "Dec 14, 2026"
  match = raw.match(/^([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (match) {
    const m = MONTH_MAP[match[1].toLowerCase()];
    if (m) return makeValidIsoDate(Number(match[3]), m, Number(match[2]));
  }

  return null;
}

/**
 * Exact linear-interpolation quantile matching NumPy / pandas default.
 */
export function computeQuantile(sortedAsc, p) {
  if (sortedAsc.length === 0) return null;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const idx = (sortedAsc.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAsc[lo];
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (idx - lo);
}

/**
 * Profile an entire dataset ({ columns, rows }) and return detailed column statistics,
 * cell-level issue flags, duplicate row tracking, and overall Health Score (0-100).
 */
export function profileDataset(dataset, options = {}) {
  const columns = Array.isArray(dataset?.columns) ? dataset.columns : [];
  const rows = Array.isArray(dataset?.rows) ? dataset.rows : [];
  const iqrFactor = Number(options.iqrFactor) > 0 ? Number(options.iqrFactor) : 1.5;

  const rowCount = rows.length;
  const colCount = columns.length;
  const totalCells = rowCount * colCount;

  // Sparse issue map per row index (only stores rows that have at least one issue)
  const rowFlags = new Array(rowCount).fill(null);

  const ensureRowFlag = (rIdx) => {
    if (!rowFlags[rIdx]) {
      rowFlags[rIdx] = {
        cells: {}, // colIdx -> Array<'missing' | 'zero' | 'negative' | 'outlier' | 'type_mismatch'>
        isDuplicate: false,
        duplicateOf: null,
      };
    }
    return rowFlags[rIdx];
  };

  const addCellIssue = (rIdx, cIdx, kind) => {
    const entry = ensureRowFlag(rIdx);
    if (!entry.cells[cIdx]) entry.cells[cIdx] = [];
    if (!entry.cells[cIdx].includes(kind)) entry.cells[cIdx].push(kind);
  };

  // 1. Exact duplicate row detection (case/whitespace-trimmed exact fingerprint)
  const seenRowFingerprints = new Map();
  const duplicateRowIndices = [];
  for (let r = 0; r < rowCount; r++) {
    const row = rows[r];
    const fp = columns.map((_, c) => String(row[c] ?? '').trim()).join('\u001F');
    if (seenRowFingerprints.has(fp)) {
      const firstIdx = seenRowFingerprints.get(fp);
      duplicateRowIndices.push(r);
      const entry = ensureRowFlag(r);
      entry.isDuplicate = true;
      entry.duplicateOf = firstIdx;
    } else {
      seenRowFingerprints.set(fp, r);
    }
  }

  let totalMissing = 0;
  let totalZeros = 0;
  let totalNegatives = 0;
  let totalOutliers = 0;
  let totalTypeMismatches = 0;
  let totalWhitespaceIssues = 0;

  // 2. Per-column type inference, stats, and cell flagging
  const columnProfiles = columns.map((name, cIdx) => {
    let missingCount = 0;
    let numericHits = 0;
    let formattedNumericHits = 0;
    let dateHits = 0;
    let whitespaceCount = 0;
    const freqMap = new Map();
    const parsedNumbers = []; // { rIdx, value, formatted }

    for (let r = 0; r < rowCount; r++) {
      const raw = rows[r]?.[cIdx] ?? '';
      const rawStr = String(raw);

      if (rawStr !== rawStr.trim() || /\s{2,}/.test(rawStr.trim())) {
        whitespaceCount += 1;
      }

      if (isMissingValue(raw)) {
        missingCount += 1;
        addCellIssue(r, cIdx, 'missing');
        continue;
      }

      const trimmed = rawStr.trim();
      freqMap.set(trimmed, (freqMap.get(trimmed) || 0) + 1);

      const numRes = parseNumericCell(raw);
      if (numRes !== null) {
        numericHits += 1;
        if (numRes.formatted) formattedNumericHits += 1;
        parsedNumbers.push({ rIdx: r, value: numRes.value, formatted: numRes.formatted });
      } else if (parseDateToIso(raw) !== null) {
        dateHits += 1;
      }
    }

    const nonMissingCount = rowCount - missingCount;
    const uniqueCount = freqMap.size;
    const numericRatio = nonMissingCount > 0 ? numericHits / nonMissingCount : 0;
    const dateRatio = nonMissingCount > 0 ? dateHits / nonMissingCount : 0;

    // Infer semantic column type
    let inferredType = 'text';
    if (nonMissingCount === 0) {
      inferredType = 'empty';
    } else if (numericRatio >= 0.7) {
      inferredType = formattedNumericHits > 0 ? 'currency_numeric' : 'numeric';
    } else if (dateRatio >= 0.7) {
      inferredType = 'date';
    } else if (uniqueCount <= Math.min(25, Math.max(8, Math.floor(nonMissingCount * 0.45)))) {
      inferredType = 'categorical';
    }

    let zeroCount = 0;
    let negativeCount = 0;
    let outlierCount = 0;
    let typeMismatchCount = 0;
    let stats = null;

    if (inferredType === 'numeric' || inferredType === 'currency_numeric') {
      // Flag non-missing cells that failed numeric parsing as type_mismatch
      const numericRowSet = new Set(parsedNumbers.map((p) => p.rIdx));
      for (let r = 0; r < rowCount; r++) {
        const raw = rows[r]?.[cIdx] ?? '';
        if (!isMissingValue(raw) && !numericRowSet.has(r)) {
          typeMismatchCount += 1;
          addCellIssue(r, cIdx, 'type_mismatch');
        }
      }

      const values = parsedNumbers.map((p) => p.value);
      const sorted = [...values].sort((a, b) => a - b);
      const sum = values.reduce((acc, v) => acc + v, 0);
      const mean = values.length > 0 ? sum / values.length : null;
      const variance =
        values.length > 1
          ? values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length
          : 0;
      const std = Math.sqrt(variance);
      const q1 = computeQuantile(sorted, 0.25);
      const median = computeQuantile(sorted, 0.5);
      const q3 = computeQuantile(sorted, 0.75);
      const iqr = q1 !== null && q3 !== null ? q3 - q1 : 0;
      const canCheckOutliers = sorted.length >= 6 && iqr > 0;
      const lowerFence = canCheckOutliers ? q1 - iqrFactor * iqr : null;
      const upperFence = canCheckOutliers ? q3 + iqrFactor * iqr : null;

      for (const item of parsedNumbers) {
        if (item.value === 0) {
          zeroCount += 1;
          addCellIssue(item.rIdx, cIdx, 'zero');
        } else if (item.value < 0) {
          negativeCount += 1;
          addCellIssue(item.rIdx, cIdx, 'negative');
        }
        if (canCheckOutliers && (item.value < lowerFence || item.value > upperFence)) {
          outlierCount += 1;
          addCellIssue(item.rIdx, cIdx, 'outlier');
        }
      }

      stats = {
        min: sorted[0] ?? null,
        q1: q1 !== null ? Number(q1.toFixed(4)) : null,
        median: median !== null ? Number(median.toFixed(4)) : null,
        mean: mean !== null ? Number(mean.toFixed(4)) : null,
        q3: q3 !== null ? Number(q3.toFixed(4)) : null,
        max: sorted[sorted.length - 1] ?? null,
        std: Number(std.toFixed(4)),
        iqr: Number(iqr.toFixed(4)),
        lowerFence: lowerFence !== null ? Number(lowerFence.toFixed(4)) : null,
        upperFence: upperFence !== null ? Number(upperFence.toFixed(4)) : null,
      };
    } else if (inferredType === 'date') {
      for (let r = 0; r < rowCount; r++) {
        const raw = rows[r]?.[cIdx] ?? '';
        if (!isMissingValue(raw) && parseDateToIso(raw) === null) {
          typeMismatchCount += 1;
          addCellIssue(r, cIdx, 'type_mismatch');
        }
      }
    }

    const topValues = Array.from(freqMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([value, count]) => ({ value, count }));

    totalMissing += missingCount;
    totalZeros += zeroCount;
    totalNegatives += negativeCount;
    totalOutliers += outlierCount;
    totalTypeMismatches += typeMismatchCount;
    totalWhitespaceIssues += whitespaceCount;

    return {
      index: cIdx,
      name,
      inferredType,
      missingCount,
      missingPercent: rowCount > 0 ? Number(((missingCount / rowCount) * 100).toFixed(1)) : 0,
      uniqueCount,
      zeroCount,
      negativeCount,
      outlierCount,
      typeMismatchCount,
      whitespaceCount,
      formattedNumericCount: formattedNumericHits,
      stats,
      topValues,
    };
  });

  // 3. Row issue rollups for instant X-Ray filtering
  let problematicRowCount = 0;
  let rowsWithMissing = 0;
  let rowsWithOutliers = 0;
  let rowsWithZerosOrNegatives = 0;
  let rowsWithMismatch = 0;

  for (let r = 0; r < rowCount; r++) {
    const entry = rowFlags[r];
    if (!entry) continue;
    problematicRowCount += 1;
    const allKinds = new Set(Object.values(entry.cells).flat());
    if (allKinds.has('missing')) rowsWithMissing += 1;
    if (allKinds.has('outlier')) rowsWithOutliers += 1;
    if (allKinds.has('zero') || allKinds.has('negative')) rowsWithZerosOrNegatives += 1;
    if (allKinds.has('type_mismatch')) rowsWithMismatch += 1;
  }

  // 4. Transparent weighted Data Health Score (0-100)
  const missingRate = totalCells > 0 ? totalMissing / totalCells : 0;
  const duplicateRate = rowCount > 0 ? duplicateRowIndices.length / rowCount : 0;
  const outlierRate = totalCells > 0 ? totalOutliers / totalCells : 0;
  const mismatchRate = totalCells > 0 ? totalTypeMismatches / totalCells : 0;
  const zeroNegRate = totalCells > 0 ? (totalZeros + totalNegatives) / totalCells : 0;
  const whitespaceRate = totalCells > 0 ? totalWhitespaceIssues / totalCells : 0;

  const missingPenalty = Math.min(35, Math.round(missingRate * 220));
  const duplicatePenalty = Math.min(20, Math.round(duplicateRate * 140));
  const outlierPenalty = Math.min(20, Math.round(outlierRate * 260));
  const mismatchPenalty = Math.min(15, Math.round(mismatchRate * 220));
  const zeroNegPenalty = Math.min(10, Math.round(zeroNegRate * 90));
  const whitespacePenalty = Math.min(5, Math.round(whitespaceRate * 40));

  const healthScore =
    rowCount === 0 || colCount === 0
      ? 100
      : Math.max(
          0,
          100 -
            missingPenalty -
            duplicatePenalty -
            outlierPenalty -
            mismatchPenalty -
            zeroNegPenalty -
            whitespacePenalty
        );

  return {
    rowCount,
    colCount,
    totalCells,
    healthScore,
    penalties: {
      missing: missingPenalty,
      duplicates: duplicatePenalty,
      outliers: outlierPenalty,
      typeMismatch: mismatchPenalty,
      zeroOrNegative: zeroNegPenalty,
      whitespace: whitespacePenalty,
    },
    totals: {
      missing: totalMissing,
      zeros: totalZeros,
      negatives: totalNegatives,
      outliers: totalOutliers,
      typeMismatches: totalTypeMismatches,
      whitespace: totalWhitespaceIssues,
      duplicates: duplicateRowIndices.length,
      problematicRows: problematicRowCount,
      rowsWithMissing,
      rowsWithOutliers,
      rowsWithZerosOrNegatives,
      rowsWithMismatch,
    },
    duplicateRowIndices,
    columns: columnProfiles,
    rowFlags,
  };
}
