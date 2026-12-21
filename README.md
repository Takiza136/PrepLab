# PrepLab

**Dataset X-Ray & Preprocessing Studio — 100% Client-Side in the Browser (EN / ID)**

Audit messy `.csv`, `.tsv`, and `.xlsx` datasets (Kaggle, Global Superstore, survey exports, office spreadsheets) before modeling or analysis. PrepLab highlights exact problematic cells (`NULL`, `ZERO/NEG`, `IQR OUTLIER`, `TYPE MISMATCH`, `DUPLICATE`) first, lets you apply controllable undoable preprocessing steps, saves local workspace history via **IndexedDB**, and generates a reproducible **Python (`pandas`)** script automatically.

## Core Capabilities

- **Zero-Server Privacy:** Files never leave your device — parsing, profiling, preprocessing, export, and dataset history (`IndexedDB`) run locally in the browser.
- **Dataset X-Ray & Anomaly Profiling:** Data Health Score (0–100), per-column statistics (`min`, `Q1`, `median`, `mean`, `Q3`, `max`, `IQR`, cardinality), missing/zero/negative counts, statistical outlier detection (`IQR 1.5×`), and exact duplicate tracking.
- **Controllable Preprocessing Pipeline:** Toggleable, undoable recipe steps with live **Before → After** health comparison:
  - Missing values (`Drop rows`, `Mean`, `Median`, `Mode`, `Custom`)
  - Outliers (`Flag column`, `Cap / Winsorize to IQR`, `Drop rows`)
  - Zeros & negatives (`Replace 0 with Median/Null`, `Abs negative`, `Drop`)
  - Cleaning & types (`Deduplicate`, `Trim whitespace`, `Currency -> Number`, `Standardize ISO Date`, `Text Case`, `ID Phone +62`)
  - ML preprocessing (`Drop columns`, `Min-Max Scaling`, `Z-Score`, `Label Encoding`, `One-Hot Encoding`)
- **Export + Python `pandas` Codegen:** Clean `.csv` (with Excel-safe UTF-8 BOM), `.xlsx`, Markdown Audit Report, and runnable Python `pandas` preprocessing script.

## Architecture

- **Zero-Dependency Core Engine (`lib/`):**
  - `lib/csv.mjs` — RFC-4180 CSV/TSV parser & serializer with automatic `,` / `;` / `\t` delimiter detection
  - `lib/profiler.mjs` — Type inference, quartiles/IQR outlier engine, cell-level flagging, and Health Score
  - `lib/preprocessor.mjs` — Immutable, deterministic Pipeline Recipe execution engine
  - `lib/codegen.mjs` — Python `pandas` script & bilingual Markdown audit report generator
  - `lib/samples.mjs` — Realistic dirty sample datasets (*Mini Global Superstore* & *E-Commerce ID*)
- **Automated Tests (`tests/`):** Node 22 built-in `node:test` suite (`npm test`)

## Local Development

```bash
npm test
```

## License

MIT © 2026 Taqiyuddin Dzaky
