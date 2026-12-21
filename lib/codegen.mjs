/**
 * PrepLab Code & Audit Report Generator (Zero-Dependency ES Module)
 * Generates clean, runnable Python (pandas + numpy) scripts reproducing the exact
 * PrepLab preprocessing recipe, plus bilingual (EN / ID) Markdown Data Quality Audit Reports.
 */

function pyStr(value) {
  return JSON.stringify(String(value ?? ''));
}

function pyList(items) {
  return `[${items.map((x) => pyStr(x)).join(', ')}]`;
}

/**
 * Generate a clean, standalone Python (pandas) preprocessing script for the active recipe.
 */
export function generatePandasScript({
  fileName = 'dataset.csv',
  delimiter = ',',
  steps = [],
} = {}) {
  const enabledSteps = steps.filter((s) => s.enabled !== false);
  const isExcel = /\.xlsx?$/i.test(fileName);
  const cleanOutName = `cleaned_${fileName.replace(/\.[^.]+$/, '')}.csv`;

  const lines = [
    '# Generated automatically by PrepLab — Dataset X-Ray & Preprocessing Studio',
    '# Reproducible Python (pandas) preprocessing pipeline',
    '',
    'import numpy as np',
    'import pandas as pd',
    '',
    `MISSING_TOKENS = ["", "null", "NA", "N/A", "NaN", "None", "nil", "-", "--", "?"]`,
  ];

  if (isExcel) {
    lines.push(`df = pd.read_excel(${pyStr(fileName)}, na_values=MISSING_TOKENS)`);
  } else {
    const sepArg = delimiter !== ',' ? `, sep=${pyStr(delimiter)}` : '';
    lines.push(`df = pd.read_csv(${pyStr(fileName)}${sepArg}, na_values=MISSING_TOKENS)`);
  }

  lines.push(`print(f"Loaded raw dataset: {df.shape[0]} rows x {df.shape[1]} columns")`, '');

  if (enabledSteps.length === 0) {
    lines.push('# No preprocessing steps configured yet — add steps in PrepLab to populate.');
  }

  enabledSteps.forEach((step, idx) => {
    const p = step.params || {};
    const stepNo = idx + 1;

    switch (step.type) {
      case 'drop_duplicates': {
        const subset =
          Array.isArray(p.columns) && p.columns.length > 0
            ? `subset=${pyList(p.columns)}, `
            : '';
        lines.push(`# Step ${stepNo}: Drop exact duplicate rows`);
        lines.push(`df = df.drop_duplicates(${subset}keep="first").reset_index(drop=True)`);
        lines.push('');
        break;
      }

      case 'handle_missing': {
        const col = p.column || '__all__';
        const strategy = p.strategy || 'drop_rows';
        lines.push(`# Step ${stepNo}: Handle missing values (${strategy} on ${col})`);
        if (strategy === 'drop_rows') {
          if (col === '__all__') {
            lines.push('df = df.dropna().reset_index(drop=True)');
          } else {
            lines.push(`df = df.dropna(subset=[${pyStr(col)}]).reset_index(drop=True)`);
          }
        } else if (strategy === 'fill_mean' || strategy === 'fill_median') {
          const fn = strategy === 'fill_mean' ? 'mean' : 'median';
          if (col === '__all__') {
            lines.push('num_cols = df.select_dtypes(include=[np.number]).columns');
            lines.push(`df[num_cols] = df[num_cols].fillna(df[num_cols].${fn}())`);
          } else {
            lines.push(`df[${pyStr(col)}] = pd.to_numeric(df[${pyStr(col)}], errors="coerce")`);
            lines.push(`df[${pyStr(col)}] = df[${pyStr(col)}].fillna(df[${pyStr(col)}].${fn}())`);
          }
        } else if (strategy === 'fill_mode') {
          if (col === '__all__') {
            lines.push('for col in df.columns:');
            lines.push('    mode_vals = df[col].mode(dropna=True)');
            lines.push('    if not mode_vals.empty:');
            lines.push('        df[col] = df[col].fillna(mode_vals.iloc[0])');
          } else {
            lines.push(`mode_vals = df[${pyStr(col)}].mode(dropna=True)`);
            lines.push('if not mode_vals.empty:');
            lines.push(`    df[${pyStr(col)}] = df[${pyStr(col)}].fillna(mode_vals.iloc[0])`);
          }
        } else if (strategy === 'fill_custom') {
          const val = pyStr(p.customValue ?? 'Unknown');
          if (col === '__all__') {
            lines.push(`df = df.fillna(${val})`);
          } else {
            lines.push(`df[${pyStr(col)}] = df[${pyStr(col)}].fillna(${val})`);
          }
        }
        lines.push('');
        break;
      }

      case 'handle_outliers': {
        const col = p.column;
        const factor = Number(p.factor) > 0 ? Number(p.factor) : 1.5;
        const strategy = p.strategy || 'cap_iqr';
        lines.push(`# Step ${stepNo}: Handle IQR (${factor}x) outliers on "${col}" (${strategy})`);
        lines.push(`s = pd.to_numeric(df[${pyStr(col)}], errors="coerce")`);
        lines.push('q1, q3 = s.quantile(0.25), s.quantile(0.75)');
        lines.push('iqr = q3 - q1');
        lines.push(`lower, upper = q1 - ${factor} * iqr, q3 + ${factor} * iqr`);
        if (strategy === 'flag_column') {
          lines.push(`df[${pyStr(`${col}_is_outlier`)}] = (s < lower) | (s > upper)`);
        } else if (strategy === 'cap_iqr') {
          lines.push(`df[${pyStr(col)}] = s.clip(lower=lower, upper=upper)`);
        } else if (strategy === 'drop_rows') {
          lines.push('df = df[~((s < lower) | (s > upper))].reset_index(drop=True)');
        }
        lines.push('');
        break;
      }

      case 'handle_zeros_negatives': {
        const col = p.column;
        const strategy = p.strategy || 'abs_negative';
        lines.push(`# Step ${stepNo}: Handle zeros/negatives on "${col}" (${strategy})`);
        lines.push(`s = pd.to_numeric(df[${pyStr(col)}], errors="coerce")`);
        if (strategy === 'abs_negative') {
          lines.push(`df[${pyStr(col)}] = s.abs()`);
        } else if (strategy === 'replace_zero_median') {
          lines.push('non_zero_median = s[s != 0].median()');
          lines.push(`df[${pyStr(col)}] = s.mask(s == 0, non_zero_median)`);
        } else if (strategy === 'replace_zero_null') {
          lines.push(`df[${pyStr(col)}] = s.mask(s == 0, np.nan)`);
        } else if (strategy === 'drop_negative_rows') {
          lines.push('df = df[~(s < 0)].reset_index(drop=True)');
        } else if (strategy === 'drop_zero_rows') {
          lines.push('df = df[~(s == 0)].reset_index(drop=True)');
        }
        lines.push('');
        break;
      }

      case 'clean_text_types': {
        const col = p.column || '__all__';
        const op = p.operation || 'trim_whitespace';
        lines.push(`# Step ${stepNo}: Clean & standardize (${op} on ${col})`);
        if (op === 'trim_whitespace') {
          if (col === '__all__') {
            lines.push('for col in df.select_dtypes(include=["object", "string"]).columns:');
            lines.push('    df[col] = df[col].astype("string").str.strip().str.replace(r"\\s{2,}", " ", regex=True)');
          } else {
            lines.push(
              `df[${pyStr(col)}] = df[${pyStr(col)}].astype("string").str.strip().str.replace(r"\\s{2,}", " ", regex=True)`
            );
          }
        } else if (op === 'parse_currency_numeric') {
          lines.push(
            `df[${pyStr(col)}] = pd.to_numeric(df[${pyStr(col)}].astype(str).str.replace(r"[^\\d.-]", "", regex=True), errors="coerce")`
          );
        } else if (op === 'standardize_date_iso') {
          lines.push(
            `df[${pyStr(col)}] = pd.to_datetime(df[${pyStr(col)}], errors="coerce", dayfirst=True).dt.strftime("%Y-%m-%d")`
          );
        } else if (op === 'lowercase' || op === 'uppercase' || op === 'title_case') {
          const pyFn = op === 'lowercase' ? 'lower' : op === 'uppercase' ? 'upper' : 'title';
          lines.push(`df[${pyStr(col)}] = df[${pyStr(col)}].astype("string").str.strip().str.${pyFn}()`);
        } else if (op === 'normalize_phone_id') {
          lines.push(
            `df[${pyStr(col)}] = df[${pyStr(col)}].astype("string").str.replace(r"[^\\d+]", "", regex=True).str.replace(r"^08", "+628", regex=True).str.replace(r"^628", "+628", regex=True)`
          );
        }
        lines.push('');
        break;
      }

      case 'drop_columns': {
        const cols = Array.isArray(p.columns) ? p.columns : [];
        if (cols.length > 0) {
          lines.push(`# Step ${stepNo}: Drop unneeded columns`);
          lines.push(`df = df.drop(columns=${pyList(cols)}, errors="ignore")`);
          lines.push('');
        }
        break;
      }

      case 'scale_numeric': {
        const col = p.column;
        const method = p.method || 'minmax';
        lines.push(`# Step ${stepNo}: Scale "${col}" using ${method}`);
        lines.push(`s = pd.to_numeric(df[${pyStr(col)}], errors="coerce")`);
        if (method === 'minmax') {
          lines.push('span = s.max() - s.min()');
          lines.push(`df[${pyStr(col)}] = 0.0 if span == 0 else (s - s.min()) / span`);
        } else {
          lines.push('std = s.std(ddof=0)');
          lines.push(`df[${pyStr(col)}] = 0.0 if std == 0 else (s - s.mean()) / std`);
        }
        lines.push('');
        break;
      }

      case 'encode_categorical': {
        const col = p.column;
        const method = p.method || 'label';
        lines.push(`# Step ${stepNo}: Encode categorical column "${col}" (${method})`);
        if (method === 'label') {
          lines.push(`df[${pyStr(col)}] = df[${pyStr(col)}].astype("category").cat.codes`);
        } else {
          lines.push(`df = pd.get_dummies(df, columns=[${pyStr(col)}], dtype=int)`);
        }
        lines.push('');
        break;
      }

      default:
        break;
    }
  });

  lines.push(`df.to_csv(${pyStr(cleanOutName)}, index=False)`);
  lines.push(`print(f"Saved cleaned dataset: {df.shape[0]} rows x {df.shape[1]} columns -> ${cleanOutName}")`);
  return lines.join('\n') + '\n';
}

/**
 * Generate a bilingual (EN / ID) Markdown Data Quality Audit Report (Before -> After).
 */
export function generateAuditMarkdown({
  fileName = 'dataset.csv',
  beforeProfile,
  afterProfile,
  steps = [],
  lang = 'en',
} = {}) {
  const isId = lang === 'id';
  const enabledSteps = steps.filter((s) => s.enabled !== false);

  const title = isId
    ? `# Laporan Audit & Preprocessing Dataset — ${fileName}`
    : `# Dataset Quality Audit & Preprocessing Report — ${fileName}`;

  const rows = [
    title,
    '',
    isId
      ? `Dibuat dengan **PrepLab** (100% lokal di browser).`
      : `Generated with **PrepLab** (100% client-side in browser).`,
    '',
    isId ? '## Ringkasan Sebelum vs Sesudah' : '## Before vs After Summary',
    '',
    isId
      ? '| Metrik | Sebelum | Sesudah |'
      : '| Metric | Before | After |',
    '| --- | ---: | ---: |',
    `| ${isId ? 'Skor Kesehatan' : 'Health Score'} | ${beforeProfile.healthScore}/100 | **${afterProfile.healthScore}/100** |`,
    `| ${isId ? 'Jumlah Baris' : 'Rows'} | ${beforeProfile.rowCount} | ${afterProfile.rowCount} |`,
    `| ${isId ? 'Jumlah Kolom' : 'Columns'} | ${beforeProfile.colCount} | ${afterProfile.colCount} |`,
    `| ${isId ? 'Sel Kosong (Missing)' : 'Missing Cells'} | ${beforeProfile.totals.missing} | ${afterProfile.totals.missing} |`,
    `| ${isId ? 'Outlier Statistik (IQR 1.5×)' : 'Statistical Outliers (IQR 1.5×)'} | ${beforeProfile.totals.outliers} | ${afterProfile.totals.outliers} |`,
    `| ${isId ? 'Nilai 0 / Negatif' : 'Zeros / Negatives'} | ${beforeProfile.totals.zeros} / ${beforeProfile.totals.negatives} | ${afterProfile.totals.zeros} / ${afterProfile.totals.negatives} |`,
    `| ${isId ? 'Baris Duplikat' : 'Duplicate Rows'} | ${beforeProfile.totals.duplicates} | ${afterProfile.totals.duplicates} |`,
    '',
    isId ? '## Langkah Pipeline yang Diterapkan' : '## Applied Pipeline Steps',
    '',
  ];

  if (enabledSteps.length === 0) {
    rows.push(isId ? '_Belum ada langkah preprocessing diterapkan._' : '_No preprocessing steps applied._');
  } else {
    enabledSteps.forEach((step, idx) => {
      rows.push(`${idx + 1}. \`${step.type}\` — ${JSON.stringify(step.params || {})}`);
    });
  }

  rows.push('', isId ? '## Profil Kolom (Sesudah)' : '## Column Profile (After)', '');
  rows.push(
    isId
      ? '| Kolom | Tipe | Missing | Nilai 0 | Negatif | Outlier | Unik |'
      : '| Column | Type | Missing | Zeros | Negatives | Outliers | Unique |'
  );
  rows.push('| --- | --- | ---: | ---: | ---: | ---: | ---: |');
  for (const col of afterProfile.columns) {
    rows.push(
      `| ${col.name} | \`${col.inferredType}\` | ${col.missingCount} (${col.missingPercent}%) | ${col.zeroCount} | ${col.negativeCount} | ${col.outlierCount} | ${col.uniqueCount} |`
    );
  }

  return rows.join('\n') + '\n';
}
