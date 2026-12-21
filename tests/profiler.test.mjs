import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../lib/csv.mjs';
import {
  isMissingValue,
  parseDateToIso,
  parseNumericCell,
  profileDataset,
} from '../lib/profiler.mjs';
import { SAMPLE_DATASETS } from '../lib/samples.mjs';

test('parseNumericCell handles US currency, Indonesian Rupiah, accounting negatives, and rejects dates/phones', () => {
  assert.deepEqual(parseNumericCell('$1,250.50'), { value: 1250.5, formatted: true });
  assert.deepEqual(parseNumericCell('Rp 150.000'), { value: 150000, formatted: true });
  assert.deepEqual(parseNumericCell('Rp 1.250.000,75'), { value: 1250000.75, formatted: true });
  assert.deepEqual(parseNumericCell('($250.00)'), { value: -250, formatted: true });
  assert.equal(parseNumericCell('2026-12-21'), null);
  assert.equal(parseNumericCell('0812-3456-7890'), null);
  assert.equal(isMissingValue('N/A'), true);
  assert.equal(isMissingValue('-'), true);
  assert.equal(isMissingValue('0'), false);
});

test('parseDateToIso parses ISO, slash, Indonesian/English named months, and rejects impossible dates', () => {
  assert.equal(parseDateToIso('2026-01-04'), '2026-01-04');
  assert.equal(parseDateToIso('15/01/2026'), '2026-01-15');
  assert.equal(parseDateToIso('Jan 07, 2026'), '2026-01-07');
  assert.equal(parseDateToIso('14 Desember 2026'), '2026-12-14');
  assert.equal(parseDateToIso('2026-02-31'), null);
  assert.equal(parseDateToIso('not-a-date'), null);
});

test('profileDataset flags missing, zeros, negatives, IQR outliers, and duplicate rows on Mini Global Superstore', () => {
  const sample = SAMPLE_DATASETS.find((s) => s.id === 'global-superstore-dirty');
  const parsed = parseCsv(sample.csv);
  const profile = profileDataset(parsed);

  assert.equal(profile.rowCount, 38);
  assert.equal(profile.colCount, 10);
  assert.ok(profile.healthScore < 90, `Expected dirty dataset healthScore < 90, got ${profile.healthScore}`);
  assert.equal(profile.totals.duplicates, 2);
  assert.ok(profile.totals.missing >= 4);
  assert.ok(profile.totals.zeros >= 2);
  assert.ok(profile.totals.negatives >= 2);
  assert.ok(profile.totals.outliers >= 2);

  const salesCol = profile.columns.find((c) => c.name === 'Sales');
  assert.equal(salesCol.inferredType, 'currency_numeric');
  assert.ok(salesCol.outlierCount >= 2);
  assert.ok(salesCol.stats.upperFence !== null && salesCol.stats.upperFence < 98500);
});

test('profileDataset handles Indonesian semicolon E-Commerce dataset cleanly', () => {
  const sample = SAMPLE_DATASETS.find((s) => s.id === 'ecommerce-id-dirty');
  const parsed = parseCsv(sample.csv);
  assert.equal(parsed.delimiter, ';');

  const profile = profileDataset(parsed);
  assert.equal(profile.totals.duplicates, 1);
  const spendCol = profile.columns.find((c) => c.name === 'Total_Belanja');
  assert.equal(spendCol.inferredType, 'currency_numeric');
  assert.ok(spendCol.outlierCount >= 2);
  assert.ok(spendCol.negativeCount >= 1);
  assert.ok(spendCol.zeroCount >= 2);
});
