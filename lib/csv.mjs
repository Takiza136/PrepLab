/**
 * PrepLab Zero-Dependency RFC-4180 CSV / TSV Parser & Serializer
 * Supports auto-delimiter detection (comma, semicolon for Indonesian Excel, tab),
 * multiline quoted fields, escaped quotes, UTF-8 BOM removal, and unique header normalization.
 */

const CANDIDATE_DELIMITERS = [',', ';', '\t'];

/**
 * Detect the most likely delimiter from the first few non-empty lines while respecting quoted strings.
 */
export function detectDelimiter(text) {
  const clean = String(text ?? '').replace(/^\uFEFF/, '');
  const lines = clean.split(/\r\n|\n|\r/).filter((line) => line.trim().length > 0).slice(0, 10);
  if (lines.length === 0) return ',';

  let bestDelimiter = ',';
  let bestScore = -1;

  for (const delim of CANDIDATE_DELIMITERS) {
    const counts = lines.map((line) => countUnquotedDelimiter(line, delim));
    const nonZero = counts.filter((c) => c > 0);
    if (nonZero.length === 0) continue;

    // Reward high consistency across rows AND higher column counts
    const first = counts[0];
    const matching = counts.filter((c) => c === first && c > 0).length;
    const avg = counts.reduce((sum, c) => sum + c, 0) / counts.length;
    const score = matching * 10 + avg;

    if (score > bestScore) {
      bestScore = score;
      bestDelimiter = delim;
    }
  }

  return bestDelimiter;
}

function countUnquotedDelimiter(line, delimiter) {
  let inQuotes = false;
  let count = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && ch === delimiter) {
      count += 1;
    }
  }
  return count;
}

/**
 * Normalize raw header cells so every column has a clean, non-empty, unique name.
 */
export function normalizeHeaders(rawHeaders) {
  const seen = new Map();
  return rawHeaders.map((raw, idx) => {
    const base = String(raw ?? '').replace(/^\uFEFF/, '').trim() || `Column_${idx + 1}`;
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

/**
 * Parse CSV/TSV text into { columns: string[], rows: string[][], delimiter: string }.
 */
export function parseCsv(text, options = {}) {
  const source = String(text ?? '').replace(/^\uFEFF/, '');
  const delimiter = options.delimiter || detectDelimiter(source);

  const matrix = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    const next = source[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && field.trim().length === 0) {
      field = '';
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      matrix.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      matrix.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  // Push trailing row if non-empty
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    matrix.push(row);
  }

  // Drop trailing completely empty lines
  while (matrix.length > 0 && matrix[matrix.length - 1].every((cell) => cell.trim() === '')) {
    matrix.pop();
  }

  if (matrix.length === 0) {
    return { columns: [], rows: [], delimiter };
  }

  const rawHeaders = matrix[0];
  const maxWidth = matrix.reduce((max, r) => Math.max(max, r.length), rawHeaders.length);
  const paddedHeaders = Array.from({ length: maxWidth }, (_, idx) => rawHeaders[idx] ?? '');
  const columns = normalizeHeaders(paddedHeaders);

  const rows = matrix.slice(1).map((r) =>
    Array.from({ length: columns.length }, (_, idx) => (r[idx] === undefined ? '' : String(r[idx])))
  );

  return { columns, rows, delimiter };
}

/**
 * Escape a single CSV cell safely per RFC-4180.
 */
function escapeCsvCell(value, delimiter) {
  const str = value === null || value === undefined ? '' : String(value);
  const needsQuotes =
    str.includes(delimiter) || str.includes('"') || str.includes('\n') || str.includes('\r');
  if (!needsQuotes) return str;
  return `"${str.replace(/"/g, '""')}"`;
}

/**
 * Serialize { columns, rows } back into a clean CSV/TSV string (optional UTF-8 BOM for Excel).
 */
export function stringifyCsv(columns, rows, options = {}) {
  const delimiter = options.delimiter || ',';
  const bom = options.bom === true ? '\uFEFF' : '';
  const headerLine = columns.map((col) => escapeCsvCell(col, delimiter)).join(delimiter);
  const bodyLines = rows.map((row) =>
    columns.map((_, idx) => escapeCsvCell(row[idx] ?? '', delimiter)).join(delimiter)
  );
  return `${bom}${[headerLine, ...bodyLines].join('\r\n')}\r\n`;
}
