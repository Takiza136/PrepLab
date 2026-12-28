# PrepLab

[![CI](https://github.com/Takiza136/PrepLab/actions/workflows/ci.yml/badge.svg)](https://github.com/Takiza136/PrepLab/actions/workflows/ci.yml)

**Dataset X-Ray & Preprocessing Studio — 100% Client-Side in the Browser (`EN / ID`)**

Live Demo: **[https://preplab-data.vercel.app](https://preplab-data.vercel.app)**

PrepLab audits messy `.csv`, `.tsv`, and `.xlsx` datasets (Kaggle dumps, Global Superstore, survey exports, office spreadsheets) **before** modeling or analysis. Instead of silently mutating your data, PrepLab highlights exact broken cells (`NULL`, `ZERO`, `NEG`, `IQR OUTLIER`, `TYPE MISMATCH`, `DUPLICATE`) first, lets you chain undoable preprocessing steps with live **Before → After** health metrics, saves local sessions via **IndexedDB**, and exports clean `.csv` / `.xlsx` files alongside a reproducible **Python (`pandas`)** script.

---

## 4-Stage Studio Workflow

| Stage | Module | What It Does |
| :---: | :--- | :--- |
| **01** | **Column Profiler** | Infers semantic types (`Numeric`, `Currency`, `Date`, `Categorical`, `Text`, `Empty`), calculates a transparent **Data Health Score (0–100)** with penalty breakdown, shows Tukey quartile strips (`Min / Q1 / Median / Mean / Q3 / Max` + `IQR 1.5×` fence), and jumps straight to anomalous rows in 1 click. |
| **02** | **X-Ray Data Grid** | Fast paginated inspection (`25/50/100/250` rows/page) with color-coded semantic cell badges, column focus filter, numeric-aware sorting, and a click-to-inspect **Cell X-Ray Inspector** showing exact raw values and statistical fences. |
| **03** | **Pipeline Builder** | Contextual quick recommendations + 8 ordered cleaning & ML operations (`Missing Values`, `IQR Outliers`, `Zeros/Negatives`, `Text/Currency/Date/ID Phone`, `Duplicates`, `Drop Columns`, `Min-Max / Z-Score Scaling`, `Label / One-Hot Encoding`) with toggle/pause, reorder, atomic Undo, and live **Cleaned vs Raw** comparison. |
| **04** | **Export & Python** | Exports RFC-4180 `.csv` / `.tsv` (custom delimiter + Excel-friendly UTF-8 BOM), `.xlsx` workbook (lazy-loaded, 0 CVEs), `.json` pipeline recipe, runnable **Python (`pandas`)** script, and bilingual `EN / ID` Markdown audit report. |

---

## Key Engineering Highlights

- **100% Local Privacy:** Zero server uploads. File parsing, statistics, preprocessing, export, and recent workspace history (`IndexedDB`, auto-pruned up to 8 sessions) execute entirely inside the browser.
- **Indonesian & Global Excel Ready:** Auto-detects `,`, `;` (Indonesian Excel CSV), and `\t` delimiters, handles UTF-8 BOM, parses multi-sheet `.xlsx` with `read-excel-file`, and exports `.xlsx` via `write-excel-file` (`0 vulnerabilities`).
- **Zero-Dependency Core Engine (`lib/`):**
  - `lib/csv.mjs` — RFC-4180 CSV/TSV parser & serializer with automatic delimiter detection
  - `lib/profiler.mjs` — Type inference, Tukey quartiles & `IQR 1.5×` outlier engine, cell flagging, and Health Score
  - `lib/preprocessor.mjs` — Immutable, deterministic Pipeline Recipe execution engine
  - `lib/codegen.mjs` — Automatic Python `pandas` script & bilingual Markdown audit report generator
  - `lib/samples.mjs` — Two built-in dirty datasets (*Mini Global Superstore* & *E-Commerce Pelanggan ID*)
- **Editorial Data Studio UI:** Bilingual `EN / ID` toggle, warm light & clean charcoal dark themes, self-hosted variable fonts (`Inter` + `JetBrains Mono`), and semantic colors reserved strictly for data anomalies.

---

## Local Development

Requires **Node.js 22+**.

```bash
# Install dependencies
npm install

# Run local dev server (Vite)
npm run dev

# Typecheck, production build, and Node 22 unit tests
npm run typecheck
npm run build
npm test
```

---

## License

MIT © 2026 Taqiyuddin Dzaky
