import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../lib/csv.mjs';
import { normalizeIndonesianPhone, runPipeline } from '../lib/preprocessor.mjs';
import { SAMPLE_DATASETS } from '../lib/samples.mjs';

test('normalizeIndonesianPhone standardizes 08, 628, and +62 formats cleanly', () => {
  assert.equal(normalizeIndonesianPhone('0812-3456-7890'), '+6281234567890');
  assert.equal(normalizeIndonesianPhone('62 813 9876 5432'), '+6281398765432');
  assert.equal(normalizeIndonesianPhone('+62 821-9988-7766'), '+6282199887766');
  assert.equal(normalizeIndonesianPhone('N/A'), 'N/A');
});

test('runPipeline improves Health Score deterministically and respects disabled/toggled steps', () => {
  const sample = SAMPLE_DATASETS.find((s) => s.id === 'global-superstore-dirty');
  const raw = parseCsv(sample.csv);

  const steps = [
    { id: 's1', type: 'drop_duplicates', enabled: true, params: {} },
    { id: 's2', type: 'clean_text_types', enabled: true, params: { column: '__all__', operation: 'trim_whitespace' } },
    { id: 's3', type: 'clean_text_types', enabled: true, params: { column: 'Sales', operation: 'parse_currency_numeric' } },
    { id: 's4', type: 'clean_text_types', enabled: true, params: { column: 'Order_Date', operation: 'standardize_date_iso' } },
    { id: 's5', type: 'handle_missing', enabled: true, params: { column: 'Sales', strategy: 'fill_median' } },
    { id: 's6', type: 'handle_missing', enabled: true, params: { column: 'Profit', strategy: 'fill_median' } },
    { id: 's7', type: 'handle_missing', enabled: true, params: { column: 'City', strategy: 'fill_mode' } },
    { id: 's8', type: 'handle_outliers', enabled: true, params: { column: 'Sales', strategy: 'cap_iqr' } },
    { id: 's9', type: 'handle_zeros_negatives', enabled: true, params: { column: 'Quantity', strategy: 'abs_negative' } },
    { id: 's10', type: 'handle_zeros_negatives', enabled: true, params: { column: 'Sales', strategy: 'replace_zero_median' } },
    // Disabled step should be skipped completely
    { id: 's11', type: 'drop_columns', enabled: false, params: { columns: ['City'] } },
  ];

  const result = runPipeline(raw, steps);

  assert.equal(result.afterProfile.totals.duplicates, 0);
  assert.equal(result.afterProfile.totals.missing, 0);
  assert.ok(result.columns.includes('City'), 'Disabled drop_columns step must not remove City');
  assert.ok(
    result.afterProfile.healthScore > result.beforeProfile.healthScore,
    `Expected healthScore improvement (${result.beforeProfile.healthScore} -> ${result.afterProfile.healthScore})`
  );

  // Check Sales no longer contains extreme outlier 98500 or 142500
  const salesIdx = result.columns.indexOf('Sales');
  const maxSales = Math.max(...result.rows.map((r) => Number(r[salesIdx])));
  assert.ok(maxSales < 10000, `Expected capped max Sales < 10000, got ${maxSales}`);
});

test('ML preprocessing steps (scale_numeric, encode_categorical label & onehot, flag outlier) work cleanly', () => {
  const raw = {
    columns: ['City', 'Amount'],
    rows: [
      ['Jakarta', '100'],
      ['Bandung', '200'],
      ['Jakarta', '300'],
      ['Pekanbaru', '400'],
      ['Bandung', '500'],
      ['Jakarta', '10000'],
    ],
  };

  const res = runPipeline(raw, [
    { id: 'm1', type: 'handle_outliers', enabled: true, params: { column: 'Amount', strategy: 'flag_column' } },
    { id: 'm2', type: 'scale_numeric', enabled: true, params: { column: 'Amount', method: 'minmax' } },
    { id: 'm3', type: 'encode_categorical', enabled: true, params: { column: 'City', method: 'onehot' } },
  ]);

  assert.ok(res.columns.includes('Amount_is_outlier'));
  assert.ok(res.columns.includes('City_jakarta'));
  assert.ok(res.columns.includes('City_bandung'));
  assert.ok(res.columns.includes('City_pekanbaru'));

  const outlierIdx = res.columns.indexOf('Amount_is_outlier');
  assert.equal(res.rows[5][outlierIdx], 'true');
  assert.equal(res.rows[0][outlierIdx], 'false');

  const amtIdx = res.columns.indexOf('Amount');
  assert.equal(res.rows[0][amtIdx], '0');
  assert.equal(res.rows[5][amtIdx], '1');
});
