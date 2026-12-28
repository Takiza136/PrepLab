import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDelimiter, normalizeHeaders, parseCsv, stringifyCsv } from '../lib/csv.mjs';

test('detectDelimiter identifies comma, Indonesian Excel semicolon, and tab delimiters safely', () => {
  assert.equal(detectDelimiter('a,b,c\n1,2,3'), ',');
  assert.equal(detectDelimiter('ID;Nama;Total\n1;Budi;Rp 150.000'), ';');
  assert.equal(detectDelimiter('col1\tcol2\tcol3\n1\t2\t3'), '\t');
  // Commas inside quotes should not fool semicolon detection
  assert.equal(detectDelimiter('Nama;Alamat;Kota\n"Budi, S.Kom";"Jl. A, No. 1";Pekanbaru'), ';');
});

test('parseCsv handles quoted fields, escaped quotes, multiline values, BOM, and duplicate headers', () => {
  const raw = '\uFEFFName,Price,Price,\n"Budi ""Boss""", "$1,250.50",100,"Line 1\nLine 2"\r\nSiti,200,300,OK\r\n\r\n';
  const parsed = parseCsv(raw);

  assert.equal(parsed.delimiter, ',');
  assert.deepEqual(parsed.columns, ['Name', 'Price', 'Price_2', 'Column_4']);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0][0], 'Budi "Boss"');
  assert.equal(parsed.rows[0][1], '$1,250.50');
  assert.equal(parsed.rows[0][3], 'Line 1\nLine 2');
});

test('normalizeHeaders fills blank headers and deduplicates collisions', () => {
  assert.deepEqual(normalizeHeaders(['', 'Sales', 'Sales', '  ']), [
    'Column_1',
    'Sales',
    'Sales_2',
    'Column_4',
  ]);
});

test('stringifyCsv round-trips RFC-4180 cells with optional UTF-8 BOM', () => {
  const cols = ['Name', 'Note'];
  const rows = [
    ['Rafi', 'Hello, "World"'],
    ['Dina', 'Simple'],
  ];
  const out = stringifyCsv(cols, rows, { bom: true });
  assert.ok(out.startsWith('\uFEFF'));
  const reparsed = parseCsv(out);
  assert.deepEqual(reparsed.columns, cols);
  assert.deepEqual(reparsed.rows, rows);
});

test('stringifyCsv preserves Indonesian semicolon delimiter with UTF-8 BOM cleanly', () => {
  const cols = ['Produk', 'Kota', 'Harga'];
  const rows = [
    ['Kopi; Robusta', 'Pekanbaru', '45000'],
    ['Teh Hijau', 'Padang', '22000'],
  ];
  const out = stringifyCsv(cols, rows, { delimiter: ';', bom: true });
  assert.ok(out.startsWith('\uFEFF'));
  const reparsed = parseCsv(out);
  assert.equal(reparsed.delimiter, ';');
  assert.deepEqual(reparsed.columns, cols);
  assert.deepEqual(reparsed.rows, rows);
});
