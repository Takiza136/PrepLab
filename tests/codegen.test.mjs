import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../lib/csv.mjs';
import { runPipeline } from '../lib/preprocessor.mjs';
import { generateAuditMarkdown, generatePandasScript } from '../lib/codegen.mjs';
import { SAMPLE_DATASETS } from '../lib/samples.mjs';

test('generatePandasScript outputs valid pandas recipe matching enabled steps and delimiter', () => {
  const steps = [
    { id: '1', type: 'drop_duplicates', enabled: true, params: {} },
    { id: '2', type: 'handle_missing', enabled: true, params: { column: 'Sales', strategy: 'fill_median' } },
    { id: '3', type: 'handle_outliers', enabled: true, params: { column: 'Sales', strategy: 'cap_iqr' } },
    { id: '4', type: 'scale_numeric', enabled: true, params: { column: 'Sales', method: 'minmax' } },
    { id: '5', type: 'encode_categorical', enabled: true, params: { column: 'City', method: 'onehot' } },
    { id: '6', type: 'drop_columns', enabled: false, params: { columns: ['Unused'] } },
  ];

  const py = generatePandasScript({
    fileName: 'ecommerce_id.csv',
    delimiter: ';',
    steps,
  });

  assert.match(py, /import pandas as pd/);
  assert.match(py, /sep=";"/);
  assert.match(py, /drop_duplicates/);
  assert.match(py, /fillna\(df\["Sales"\]\.median\(\)\)/);
  assert.match(py, /clip\(lower=lower, upper=upper\)/);
  assert.match(py, /pd\.get_dummies/);
  assert.doesNotMatch(py, /Unused/, 'Disabled steps must not appear in generated script');
});

test('generateAuditMarkdown supports bilingual EN and ID reports', () => {
  const sample = SAMPLE_DATASETS[0];
  const raw = parseCsv(sample.csv);
  const res = runPipeline(raw, [
    { id: '1', type: 'drop_duplicates', enabled: true, params: {} },
  ]);

  const mdEn = generateAuditMarkdown({
    fileName: sample.fileName,
    beforeProfile: res.beforeProfile,
    afterProfile: res.afterProfile,
    steps: [{ id: '1', type: 'drop_duplicates', enabled: true, params: {} }],
    lang: 'en',
  });
  const mdId = generateAuditMarkdown({
    fileName: sample.fileName,
    beforeProfile: res.beforeProfile,
    afterProfile: res.afterProfile,
    steps: [{ id: '1', type: 'drop_duplicates', enabled: true, params: {} }],
    lang: 'id',
  });

  assert.match(mdEn, /Before vs After Summary/);
  assert.match(mdId, /Ringkasan Sebelum vs Sesudah/);
});

test('generatePandasScript handles zero active steps cleanly', () => {
  const py = generatePandasScript({
    fileName: 'raw_survey.csv',
    delimiter: ',',
    steps: [{ id: '1', type: 'drop_duplicates', enabled: false, params: {} }],
  });

  assert.match(py, /import pandas as pd/);
  assert.match(py, /raw_survey\.csv/);
  assert.doesNotMatch(py, /drop_duplicates/);
});
