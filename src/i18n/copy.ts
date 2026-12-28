export type Lang = 'en' | 'id';

export interface CopyDictionary {
  brandTagline: string;
  privacyPill: string;
  nav: {
    profiler: string;
    xrayGrid: string;
    pipeline: string;
    export: string;
    soonTag: string;
  };
  actions: {
    newDataset: string;
    historyBtn: string;
    back: string;
    backToUpload: string;
    prevStep: string;
    nextStep: string;
    switchThemeLight: string;
    switchThemeDark: string;
    chooseFile: string;
    trySample: string;
    loading: string;
    clearSearch: string;
  };
  upload: {
    eyebrow: string;
    headline: string;
    subheadline: string;
    dropTitle: string;
    dropActiveTitle: string;
    dropHint: string;
    formatsBadge: string;
    localGuarantee: string;
    samplesHeading: string;
    samplesSubheading: string;
    loadSampleCta: string;
    workflowHeading: string;
    workflowSteps: Array<{ step: string; title: string; desc: string }>;
    errors: {
      unsupportedFormat: string;
      legacyXls: string;
      fileTooLarge: string;
      emptyDataset: string;
      parseFailed: string;
    };
  };
  summary: {
    healthScoreLabel: string;
    healthBands: {
      clean: string;
      fair: string;
      needsWork: string;
      critical: string;
    };
    scoreFormulaTitle: string;
    noPenalties: string;
    penalties: {
      missing: string;
      duplicates: string;
      outliers: string;
      typeMismatch: string;
      zeroOrNegative: string;
      whitespace: string;
    };
    kpis: {
      rows: string;
      columns: string;
      cellsUnit: string;
      rowsUnit: string;
      missing: string;
      outliers: string;
      zeroNeg: string;
      duplicates: string;
      problemRows: string;
    };
    meta: {
      delimiter: string;
      comma: string;
      semicolon: string;
      tab: string;
      sheet: string;
      sampleTag: string;
      uploadedTag: string;
      viewCleaned: string;
      viewRaw: string;
      pipelineActiveBadge: (activeCount: number) => string;
      beforeScoreLabel: (beforeScore: number) => string;
    };
  };
  profiler: {
    sectionTitle: string;
    sectionSubtitle: string;
    searchPlaceholder: string;
    filters: {
      all: string;
      issues: string;
      numeric: string;
      categorical: string;
      date: string;
    };
    sortLabel: string;
    sortOptions: {
      original: string;
      issuesDesc: string;
      missingDesc: string;
      nameAsc: string;
    };
    showingCount: (shown: number, total: number) => string;
    emptyFilter: string;
    typeLabels: {
      numeric: string;
      currency_numeric: string;
      date: string;
      categorical: string;
      text: string;
      empty: string;
    };
    card: {
      completeness: string;
      missing: string;
      unique: string;
      zeros: string;
      negatives: string;
      outliers: string;
      mismatch: string;
      whitespace: string;
      formattedCurrency: string;
      cleanBadge: string;
      distributionTitle: string;
      iqrFenceLabel: string;
      iqrInsufficient: string;
      topValuesTitle: string;
      noValues: string;
      statMin: string;
      statQ1: string;
      statMedian: string;
      statMean: string;
      statQ3: string;
      statMax: string;
      statStd: string;
      inspectInGrid: string;
    };
  };
  xray: {
    sectionTitle: string;
    sectionSubtitle: string;
    searchPlaceholder: string;
    allColumnsOption: string;
    columnFilterLabel: string;
    rowsPerPageLabel: string;
    highlightToggle: string;
    filters: {
      all: string;
      issues: string;
      missing: string;
      outlier: string;
      zeroNeg: string;
      mismatch: string;
      duplicate: string;
    };
    badges: {
      missing: string;
      outlier: string;
      zero: string;
      negative: string;
      mismatch: string;
      duplicate: string;
      emptyBlank: string;
    };
    inspector: {
      rowLabel: string;
      rawValueLabel: string;
      issuesLabel: string;
      cleanCell: string;
      duplicateOfRow: (originRow: number) => string;
      iqrRangeNote: (lower: string, upper: string) => string;
      whitespaceNote: string;
      hintClickCell: string;
      closeAria: string;
    };
    pagination: {
      showing: (from: number, to: number, filtered: number, total: number) => string;
      pageOf: (page: number, totalPages: number) => string;
      prev: string;
      next: string;
    };
    emptyState: string;
    sortAscTitle: string;
    sortDescTitle: string;
    sortClearTitle: string;
  };
  pipeline: {
    sectionTitle: string;
    sectionSubtitle: string;
    composerTitle: string;
    groupCleaning: string;
    groupMl: string;
    operationLabel: string;
    targetColumnLabel: string;
    allColumnsOption: string;
    strategyLabel: string;
    customValueLabel: string;
    customValuePlaceholder: string;
    iqrFactorLabel: string;
    maxCategoriesLabel: string;
    selectColumnsHint: string;
    subsetOptionalHint: string;
    noNumericColumns: string;
    noCategoricalColumns: string;
    addStepCta: string;
    suggestionsTitle: string;
    suggestionsEmpty: string;
    recipeTitle: string;
    stepCountLabel: (active: number, total: number) => string;
    undoBtn: string;
    clearAllBtn: string;
    emptyRecipeTitle: string;
    emptyRecipeHint: string;
    previewInXRay: string;
    beforeAfterTitle: string;
    metricScore: string;
    metricRows: string;
    metricCols: string;
    metricMissing: string;
    metricOutliers: string;
    metricZeroNeg: string;
    metricDuplicates: string;
    stepPaused: string;
    stepNoChange: string;
    impactCells: (n: number) => string;
    impactRowsRemoved: (n: number) => string;
    impactColsAdded: (n: number) => string;
    impactColsRemoved: (n: number) => string;
    toggleEnableAria: string;
    togglePauseAria: string;
    moveUpAria: string;
    moveDownAria: string;
    removeStepAria: string;
    operations: {
      drop_duplicates: string;
      handle_missing: string;
      handle_outliers: string;
      handle_zeros_negatives: string;
      clean_text_types: string;
      drop_columns: string;
      scale_numeric: string;
      encode_categorical: string;
    };
    strategies: {
      drop_rows: string;
      fill_mean: string;
      fill_median: string;
      fill_mode: string;
      fill_custom: string;
      cap_iqr: string;
      flag_column: string;
      abs_negative: string;
      replace_zero_median: string;
      replace_zero_null: string;
      drop_negative_rows: string;
      drop_zero_rows: string;
      trim_whitespace: string;
      parse_currency_numeric: string;
      standardize_date_iso: string;
      normalize_phone_id: string;
      title_case: string;
      lowercase: string;
      uppercase: string;
      minmax: string;
      zscore: string;
      label: string;
      onehot: string;
    };
    suggestionLabels: {
      dropDuplicates: (count: number) => string;
      trimWhitespace: (count: number) => string;
      parseCurrency: (col: string) => string;
      standardizeDate: (col: string) => string;
      normalizePhone: (col: string) => string;
      fillMissingMedian: (col: string) => string;
      fillMissingMode: (col: string) => string;
      capOutliers: (col: string) => string;
      absNegatives: (col: string) => string;
    };
  };
  exportCenter: {
    sectionTitle: string;
    sectionSubtitle: string;
    readySummary: (rows: number, cols: number, steps: number) => string;
    noStepsHint: string;
    dataFilesTitle: string;
    csvCardTitle: string;
    csvCardDesc: string;
    delimiterLabel: string;
    bomLabel: string;
    downloadCsvBtn: string;
    xlsxCardTitle: string;
    xlsxCardDesc: string;
    downloadXlsxBtn: string;
    exportingBtn: string;
    xlsxError: string;
    recipeCardTitle: string;
    recipeCardDesc: string;
    downloadJsonBtn: string;
    codeTabPython: string;
    codeTabAudit: string;
    copyBtn: string;
    copiedBtn: string;
    downloadPyBtn: string;
    downloadMdBtn: string;
    pythonNote: string;
    auditNote: string;
  };
  history: {
    sectionTitle: string;
    sectionSubtitle: string;
    drawerTitle: string;
    drawerSubtitle: string;
    emptyTitle: string;
    emptyHint: string;
    resumeCta: string;
    activeBadge: string;
    stepsBadge: (count: number) => string;
    scoreDiff: (before: number, after: number) => string;
    clearAllBtn: string;
    deleteAria: string;
    closeAria: string;
    justNow: string;
    minutesAgo: (m: number) => string;
    hoursAgo: (h: number) => string;
    daysAgo: (d: number) => string;
  };
  comingSoon: {
    xrayTitle: string;
    xrayDesc: string;
    pipelineTitle: string;
    pipelineDesc: string;
    exportTitle: string;
    exportDesc: string;
    backToProfiler: string;
  };
  footer: {
    localNote: string;
    prNote: string;
  };
}

export const COPY: Record<Lang, CopyDictionary> = {
  en: {
    brandTagline: 'Dataset X-Ray & Preprocessing Studio',
    privacyPill: '100% local in browser',
    nav: {
      profiler: 'Column Profiler',
      xrayGrid: 'X-Ray Data Grid',
      pipeline: 'Pipeline Builder',
      export: 'Export & Python',
      soonTag: 'Next PR',
    },
    actions: {
      newDataset: 'Load another file',
      historyBtn: 'History',
      back: 'Back',
      backToUpload: 'Back to Upload',
      prevStep: 'Prev',
      nextStep: 'Next',
      switchThemeLight: 'Switch to light mode',
      switchThemeDark: 'Switch to dark mode',
      chooseFile: 'Browse file',
      trySample: 'Load sample',
      loading: 'Analyzing dataset...',
      clearSearch: 'Reset filters',
    },
    upload: {
      eyebrow: 'DATASET DIAGNOSTICS · CLIENT-SIDE',
      headline: 'Inspect every broken cell before you clean.',
      subheadline:
        'Drop a messy CSV, TSV, or Excel workbook. PrepLab profiles every column, flags missing tokens, zeros, negatives, duplicates, and IQR 1.5x outliers — without uploading your data anywhere.',
      dropTitle: 'Drop your CSV, TSV, or XLSX file here',
      dropActiveTitle: 'Release to run Dataset X-Ray',
      dropHint: 'Auto-detects comma, semicolon (;), and tab delimiters. Multi-sheet .xlsx supported.',
      formatsBadge: '.csv · .tsv · .xlsx (up to 35 MB)',
      localGuarantee: 'Zero server uploads — all parsing and statistics execute locally in your browser.',
      samplesHeading: 'Or start immediately with a dirty sample dataset',
      samplesSubheading: 'Preloaded with realistic errors so you can test the X-Ray engine in one click.',
      loadSampleCta: 'Inspect sample',
      workflowHeading: 'How PrepLab works',
      workflowSteps: [
        {
          step: '01',
          title: 'X-Ray & Profile',
          desc: 'Detect semantic types, missing tokens, suspicious zeros/negatives, exact duplicates, and IQR 1.5x statistical outliers.',
        },
        {
          step: '02',
          title: 'Controlled Pipeline',
          desc: 'Apply toggleable, undoable cleaning & ML preprocessing steps while watching your Health Score improve live.',
        },
        {
          step: '03',
          title: 'Clean Data + Python',
          desc: 'Export clean CSV/XLSX alongside an auto-generated pandas script that reproduces every single step.',
        },
      ],
      errors: {
        unsupportedFormat: 'Unsupported file format. Please upload a .csv, .tsv, or .xlsx file.',
        legacyXls: 'Legacy .xls (97–2003) files are not supported directly. Please save as .xlsx or .csv first.',
        fileTooLarge: 'File exceeds the 35 MB browser limit. Split the file or export a smaller subset first.',
        emptyDataset: 'This file appears to have no header or data rows to analyze.',
        parseFailed: 'Could not read this file. Make sure it is a valid CSV, TSV, or XLSX document.',
      },
    },
    summary: {
      healthScoreLabel: 'Data Health Score',
      healthBands: {
        clean: 'Production Ready',
        fair: 'Minor Issues',
        needsWork: 'Needs Cleaning',
        critical: 'High Risk Data',
      },
      scoreFormulaTitle: 'Score deduction breakdown',
      noPenalties: 'No quality penalties detected across all cells.',
      penalties: {
        missing: 'Missing cells',
        duplicates: 'Duplicate rows',
        outliers: 'IQR outliers',
        typeMismatch: 'Type mismatches',
        zeroOrNegative: 'Zeros / negatives',
        whitespace: 'Whitespace noise',
      },
      kpis: {
        rows: 'Rows',
        columns: 'Columns',
        cellsUnit: 'cells',
        rowsUnit: 'rows',
        missing: 'Missing cells',
        outliers: 'IQR 1.5x outliers',
        zeroNeg: 'Zeros / Negatives',
        duplicates: 'Duplicate rows',
        problemRows: 'Rows with issues',
      },
      meta: {
        delimiter: 'Delimiter',
        comma: 'Comma (,)',
        semicolon: 'Semicolon (;)',
        tab: 'Tab (\\t)',
        sheet: 'Sheet',
        sampleTag: 'Sample',
        uploadedTag: 'Local file',
        viewCleaned: 'Cleaned',
        viewRaw: 'Raw',
        pipelineActiveBadge: (activeCount) => `${activeCount} pipeline ${activeCount === 1 ? 'step' : 'steps'}`,
        beforeScoreLabel: (beforeScore) => `from ${beforeScore}`,
      },
    },
    profiler: {
      sectionTitle: 'Column X-Ray Profile',
      sectionSubtitle: 'Every column inspected for semantic type, completeness, anomalies, and statistical distribution.',
      searchPlaceholder: 'Search column name...',
      filters: {
        all: 'All columns',
        issues: 'With issues',
        numeric: 'Numeric',
        categorical: 'Categorical / Text',
        date: 'Date',
      },
      sortLabel: 'Sort',
      sortOptions: {
        original: 'Original order',
        issuesDesc: 'Most issues first',
        missingDesc: 'Highest missing %',
        nameAsc: 'Name (A–Z)',
      },
      showingCount: (shown, total) => `Showing ${shown} of ${total} columns`,
      emptyFilter: 'No columns match your current search or filter.',
      typeLabels: {
        numeric: 'Numeric',
        currency_numeric: 'Currency / Formatted',
        date: 'Date',
        categorical: 'Categorical',
        text: 'Text',
        empty: 'Empty',
      },
      card: {
        completeness: 'Filled',
        missing: 'Missing',
        unique: 'Unique',
        zeros: 'Zero',
        negatives: 'Negative',
        outliers: 'Outlier',
        mismatch: 'Mismatch',
        whitespace: 'Whitespace',
        formattedCurrency: 'Formatted',
        cleanBadge: 'No anomalies',
        distributionTitle: 'Distribution (Tukey quartiles)',
        iqrFenceLabel: 'IQR 1.5x fence',
        iqrInsufficient: 'Need >= 6 varied values for IQR fence',
        topValuesTitle: 'Most frequent values',
        noValues: 'All cells in this column are empty.',
        statMin: 'Min',
        statQ1: 'Q1',
        statMedian: 'Median',
        statMean: 'Mean',
        statQ3: 'Q3',
        statMax: 'Max',
        statStd: 'Std',
        inspectInGrid: 'Inspect in X-Ray Grid',
      },
    },
    xray: {
      sectionTitle: 'Interactive X-Ray Data Grid',
      sectionSubtitle:
        'Click any cell to inspect exact raw values, anomaly flags, and Tukey IQR 1.5x statistical fences.',
      searchPlaceholder: 'Search rows or values...',
      allColumnsOption: 'All columns',
      columnFilterLabel: 'Column',
      rowsPerPageLabel: 'Rows',
      highlightToggle: 'X-Ray highlights',
      filters: {
        all: 'All rows',
        issues: 'Issues only',
        missing: 'Missing',
        outlier: 'Outliers',
        zeroNeg: 'Zeros / Neg',
        mismatch: 'Mismatch',
        duplicate: 'Duplicates',
      },
      badges: {
        missing: 'NULL',
        outlier: 'OUTLIER',
        zero: 'ZERO',
        negative: 'NEG',
        mismatch: 'TYPE',
        duplicate: 'DUP',
        emptyBlank: 'empty',
      },
      inspector: {
        rowLabel: 'Row',
        rawValueLabel: 'Raw value',
        issuesLabel: 'Diagnostics',
        cleanCell: 'Clean cell — no anomalies flagged.',
        duplicateOfRow: (originRow) => `Exact duplicate of Row #${originRow}`,
        iqrRangeNote: (lower, upper) => `Outside IQR 1.5x fence [${lower}, ${upper}]`,
        whitespaceNote: 'Contains leading/trailing or repeated spaces',
        hintClickCell: 'Tip: click any highlighted cell to inspect its exact raw value and statistical fence.',
        closeAria: 'Close cell inspector',
      },
      pagination: {
        showing: (from, to, filtered, total) =>
          filtered === total
            ? `Showing ${from.toLocaleString()}–${to.toLocaleString()} of ${total.toLocaleString()} rows`
            : `Showing ${from.toLocaleString()}–${to.toLocaleString()} of ${filtered.toLocaleString()} matching (${total.toLocaleString()} total)`,
        pageOf: (page, totalPages) => `Page ${page.toLocaleString()} / ${totalPages.toLocaleString()}`,
        prev: 'Prev',
        next: 'Next',
      },
      emptyState: 'No rows match your active filter or search query.',
      sortAscTitle: 'Sort ascending',
      sortDescTitle: 'Sort descending',
      sortClearTitle: 'Reset sort order',
    },
    pipeline: {
      sectionTitle: 'Preprocessing Pipeline Builder',
      sectionSubtitle:
        'Chain ordered, undoable cleaning and ML steps. Every change recalculates your Health Score live without mutating the raw file.',
      composerTitle: 'Add step',
      groupCleaning: 'Data Cleaning',
      groupMl: 'ML Feature Prep',
      operationLabel: 'Operation',
      targetColumnLabel: 'Target column',
      allColumnsOption: 'All columns',
      strategyLabel: 'Strategy',
      customValueLabel: 'Custom fill value',
      customValuePlaceholder: 'e.g. Unknown or 0',
      iqrFactorLabel: 'IQR multiplier',
      maxCategoriesLabel: 'Max one-hot columns',
      selectColumnsHint: 'Select one or more columns (at least 1 column must remain):',
      subsetOptionalHint: 'Optional subset columns (leave unchecked to compare full rows):',
      noNumericColumns: 'No numeric columns detected in the current dataset.',
      noCategoricalColumns: 'No categorical or text columns detected.',
      addStepCta: 'Add step to pipeline',
      suggestionsTitle: 'Quick recommendations (detected in current data)',
      suggestionsEmpty: 'No obvious cleaning issues left — your dataset looks tidy.',
      recipeTitle: 'Active pipeline recipe',
      stepCountLabel: (active, total) => `${active} active · ${total} total`,
      undoBtn: 'Undo',
      clearAllBtn: 'Clear all',
      emptyRecipeTitle: 'No preprocessing steps yet',
      emptyRecipeHint:
        'Pick a quick recommendation above or configure a step on the left. You can pause, reorder, or undo any step anytime.',
      previewInXRay: 'Inspect cleaned data in X-Ray Grid',
      beforeAfterTitle: 'Before → After impact',
      metricScore: 'Health Score',
      metricRows: 'Rows',
      metricCols: 'Columns',
      metricMissing: 'Missing',
      metricOutliers: 'Outliers',
      metricZeroNeg: 'Zero / Neg',
      metricDuplicates: 'Duplicates',
      stepPaused: 'Paused',
      stepNoChange: 'No rows/cells changed',
      impactCells: (n) => `${n.toLocaleString()} ${n === 1 ? 'cell' : 'cells'} updated`,
      impactRowsRemoved: (n) => `−${n.toLocaleString()} ${n === 1 ? 'row' : 'rows'}`,
      impactColsAdded: (n) => `+${n} ${n === 1 ? 'col' : 'cols'}`,
      impactColsRemoved: (n) => `−${n} ${n === 1 ? 'col' : 'cols'}`,
      toggleEnableAria: 'Enable step',
      togglePauseAria: 'Pause step',
      moveUpAria: 'Move step up',
      moveDownAria: 'Move step down',
      removeStepAria: 'Remove step',
      operations: {
        drop_duplicates: 'Drop duplicate rows',
        handle_missing: 'Handle missing values',
        handle_outliers: 'Handle IQR outliers',
        handle_zeros_negatives: 'Handle zeros & negatives',
        clean_text_types: 'Clean text, currency, dates & phones',
        drop_columns: 'Drop columns',
        scale_numeric: 'Scale numeric column (ML)',
        encode_categorical: 'Encode categorical column (ML)',
      },
      strategies: {
        drop_rows: 'Drop rows',
        fill_mean: 'Fill with Mean',
        fill_median: 'Fill with Median',
        fill_mode: 'Fill with Mode (most frequent)',
        fill_custom: 'Fill with custom value',
        cap_iqr: 'Cap / Winsorize to IQR fence',
        flag_column: 'Add boolean flag column (_is_outlier)',
        abs_negative: 'Convert negatives to absolute (+)',
        replace_zero_median: 'Replace 0 with non-zero median',
        replace_zero_null: 'Replace 0 with blank (null)',
        drop_negative_rows: 'Drop rows with negative values',
        drop_zero_rows: 'Drop rows with zero values',
        trim_whitespace: 'Trim & collapse extra spaces',
        parse_currency_numeric: 'Parse currency ($ / Rp) to pure number',
        standardize_date_iso: 'Standardize dates to YYYY-MM-DD',
        normalize_phone_id: 'Normalize Indonesian phone (+628...)',
        title_case: 'Convert to Title Case',
        lowercase: 'Convert to lowercase',
        uppercase: 'Convert to UPPERCASE',
        minmax: 'Min-Max Scaling [0, 1]',
        zscore: 'Z-Score Standardization (mean 0, std 1)',
        label: 'Label Encoding (0, 1, 2...)',
        onehot: 'One-Hot Encoding (0/1 columns)',
      },
      suggestionLabels: {
        dropDuplicates: (count) => `Drop ${count.toLocaleString()} duplicate rows`,
        trimWhitespace: (count) => `Trim whitespace (${count.toLocaleString()} cells)`,
        parseCurrency: (col) => `Parse currency in ${col}`,
        standardizeDate: (col) => `Standardize dates in ${col}`,
        normalizePhone: (col) => `Normalize ID phones in ${col}`,
        fillMissingMedian: (col) => `Fill missing in ${col} (Median)`,
        fillMissingMode: (col) => `Fill missing in ${col} (Mode)`,
        capOutliers: (col) => `Cap IQR outliers in ${col}`,
        absNegatives: (col) => `Fix negatives in ${col} (Abs)`,
      },
    },
    exportCenter: {
      sectionTitle: 'Export Center & Reproducible Python',
      sectionSubtitle:
        'Download your cleaned dataset as CSV or Excel alongside an auto-generated pandas script and audit report.',
      readySummary: (rows, cols, steps) =>
        `Ready to export: ${rows.toLocaleString()} rows × ${cols} columns (${steps} active ${
          steps === 1 ? 'step' : 'steps'
        })`,
      noStepsHint:
        'No active pipeline steps yet — exporting now will output the current parsed dataset as-is.',
      dataFilesTitle: 'Download cleaned data & recipe',
      csvCardTitle: 'Clean CSV / TSV',
      csvCardDesc:
        'RFC-4180 compliant flat file. Enable UTF-8 BOM so Microsoft Excel opens Indonesian characters cleanly.',
      delimiterLabel: 'Delimiter',
      bomLabel: 'Include UTF-8 BOM (Excel-friendly)',
      downloadCsvBtn: 'Download .csv',
      xlsxCardTitle: 'Clean Excel Workbook (.xlsx)',
      xlsxCardDesc:
        'Ready-to-open spreadsheet with bold headers, numeric typing preserved, and auto-sized columns.',
      downloadXlsxBtn: 'Download .xlsx',
      exportingBtn: 'Generating .xlsx...',
      xlsxError: 'Could not generate .xlsx file in this browser.',
      recipeCardTitle: 'Pipeline Recipe & Audit (.json)',
      recipeCardDesc:
        'Save the ordered step configuration and Before → After quality metrics for documentation.',
      downloadJsonBtn: 'Download .json',
      codeTabPython: 'Python (pandas) Script',
      codeTabAudit: 'Audit Report (.md)',
      copyBtn: 'Copy',
      copiedBtn: 'Copied',
      downloadPyBtn: 'Download .py',
      downloadMdBtn: 'Download .md',
      pythonNote: 'Drop straight into Google Colab or Jupyter Notebook to reproduce every step.',
      auditNote: 'Bilingual summary comparing raw vs cleaned metrics — ready for reports or thesis.',
    },
    history: {
      sectionTitle: 'Resume a recent local session',
      sectionSubtitle:
        'Saved automatically in browser IndexedDB — your files and pipeline recipes never leave this device.',
      drawerTitle: 'Local Session History',
      drawerSubtitle: 'Stored privately in your browser (IndexedDB)',
      emptyTitle: 'No saved sessions yet',
      emptyHint: 'Upload a file or open a sample dataset and PrepLab will save your progress here.',
      resumeCta: 'Resume',
      activeBadge: 'Open',
      stepsBadge: (count) => `${count} ${count === 1 ? 'step' : 'steps'}`,
      scoreDiff: (before, after) => (before === after ? `Score ${after}` : `Score ${before} → ${after}`),
      clearAllBtn: 'Clear history',
      deleteAria: 'Delete saved session',
      closeAria: 'Close history panel',
      justNow: 'Just now',
      minutesAgo: (m) => `${m}m ago`,
      hoursAgo: (h) => `${h}h ago`,
      daysAgo: (d) => `${d}d ago`,
    },
    comingSoon: {
      xrayTitle: 'Interactive X-Ray Data Grid — Coming in PR #3',
      xrayDesc:
        'Cell-level color inspection (NULL, ZERO/NEG, IQR OUTLIER with exact fence tooltips, TYPE MISMATCH, and DUPLICATE row highlights) with fast pagination and issue filters.',
      pipelineTitle: 'Undoable Preprocessing Pipeline — Coming in PR #4',
      pipelineDesc:
        'Build an ordered recipe to handle missing values, cap/drop IQR outliers, fix zeros/negatives, standardize currency/dates/ID phones, scale numerics, and encode categories with live Before -> After score diff.',
      exportTitle: 'Export Center, Pandas Codegen & Local History — Coming in PR #5',
      exportDesc:
        'Download clean CSV/XLSX, copy auto-generated Python pandas scripts, export EN/ID audit reports, and resume previous sessions via IndexedDB.',
      backToProfiler: 'Back to Column Profiler',
    },
    footer: {
      localNote: 'PrepLab runs 100% client-side. No rows leave your device.',
      prNote: 'PrepLab v1.0 · Open-Source Data Studio',
    },
  },
  id: {
    brandTagline: 'Studio X-Ray & Preprocessing Dataset',
    privacyPill: '100% lokal di browser',
    nav: {
      profiler: 'Profil Kolom',
      xrayGrid: 'Tabel X-Ray',
      pipeline: 'Pipeline Cleaning',
      export: 'Ekspor & Python',
      soonTag: 'PR Berikutnya',
    },
    actions: {
      newDataset: 'Ganti file lain',
      historyBtn: 'Riwayat',
      back: 'Kembali',
      backToUpload: 'Kembali ke Upload',
      prevStep: 'Sebelumnya',
      nextStep: 'Lanjut',
      switchThemeLight: 'Ganti ke mode terang',
      switchThemeDark: 'Ganti ke mode gelap',
      chooseFile: 'Pilih file',
      trySample: 'Muat sampel',
      loading: 'Menganalisis dataset...',
      clearSearch: 'Reset filter',
    },
    upload: {
      eyebrow: 'DIAGNOSA DATASET · 100% LOKAL',
      headline: 'Bedah semua sel bermasalah sebelum dirapikan.',
      subheadline:
        'Unggah file CSV, TSV, atau Excel yang kotor. PrepLab memindai tiap kolom, menandai sel kosong, nilai 0/negatif, duplikat, dan outlier statistik IQR 1.5x — tanpa mengunggah file ke server mana pun.',
      dropTitle: 'Tarik file CSV, TSV, atau XLSX ke sini',
      dropActiveTitle: 'Lepaskan untuk memindai X-Ray',
      dropHint: 'Otomatis mendeteksi pemisah koma (,), titik koma (; Excel ID), dan tab. Mendukung multi-sheet .xlsx.',
      formatsBadge: '.csv · .tsv · .xlsx (maks. 35 MB)',
      localGuarantee: 'Tanpa unggah ke server — seluruh pembacaan dan perhitungan statistik berjalan lokal di browsermu.',
      samplesHeading: 'Atau langsung coba dengan dataset sampel kotor',
      samplesSubheading: 'Sudah diisi error realistis agar fitur X-Ray bisa langsung diuji dalam 1 klik.',
      loadSampleCta: 'Uji sampel ini',
      workflowHeading: 'Alur kerja PrepLab',
      workflowSteps: [
        {
          step: '01',
          title: 'X-Ray & Profil',
          desc: 'Deteksi tipe kolom, token kosong (N/A, null), nilai 0/negatif mencurigakan, duplikat, dan outlier IQR 1.5x.',
        },
        {
          step: '02',
          title: 'Pipeline Terkontrol',
          desc: 'Tambahkan langkah pembersihan & fitur ML yang bisa di-toggle atau undo sambil melihat kenaikan Health Score.',
        },
        {
          step: '03',
          title: 'Data Bersih + Python',
          desc: 'Unduh CSV/XLSX bersih sekaligus skrip Python (pandas) otomatis yang mengulang seluruh langkahmu.',
        },
      ],
      errors: {
        unsupportedFormat: 'Format file belum didukung. Gunakan file .csv, .tsv, atau .xlsx.',
        legacyXls: 'Format lawas .xls (Excel 97–2003) belum didukung langsung. Simpan ulang ke .xlsx atau .csv dulu.',
        fileTooLarge: 'Ukuran file melebihi batas aman browser (35 MB). Pecah file atau ambil sebagian dulu.',
        emptyDataset: 'File ini kosong atau tidak memiliki header dan baris data untuk dianalisis.',
        parseFailed: 'Gagal membaca file. Pastikan struktur CSV, TSV, atau XLSX tidak rusak.',
      },
    },
    summary: {
      healthScoreLabel: 'Skor Kesehatan Data',
      healthBands: {
        clean: 'Siap Dipakai',
        fair: 'Masalah Ringan',
        needsWork: 'Perlu Dibersihkan',
        critical: 'Data Berisiko Tinggi',
      },
      scoreFormulaTitle: 'Rincian pengurangan skor',
      noPenalties: 'Tidak ditemukan penalti kualitas di seluruh sel dataset.',
      penalties: {
        missing: 'Sel kosong',
        duplicates: 'Baris duplikat',
        outliers: 'Outlier IQR',
        typeMismatch: 'Tipe campur',
        zeroOrNegative: 'Nilai 0 / negatif',
        whitespace: 'Spasi berlebih',
      },
      kpis: {
        rows: 'Baris',
        columns: 'Kolom',
        cellsUnit: 'sel',
        rowsUnit: 'baris',
        missing: 'Sel kosong',
        outliers: 'Outlier IQR 1.5x',
        zeroNeg: 'Nilai 0 / Negatif',
        duplicates: 'Baris duplikat',
        problemRows: 'Baris bermasalah',
      },
      meta: {
        delimiter: 'Pemisah',
        comma: 'Koma (,)',
        semicolon: 'Titik koma (;)',
        tab: 'Tab (\\t)',
        sheet: 'Sheet',
        sampleTag: 'Sampel',
        uploadedTag: 'File lokal',
        viewCleaned: 'Hasil Bersih',
        viewRaw: 'Data Mentah',
        pipelineActiveBadge: (activeCount) => `${activeCount} langkah aktif`,
        beforeScoreLabel: (beforeScore) => `dari ${beforeScore}`,
      },
    },
    profiler: {
      sectionTitle: 'Profil X-Ray per Kolom',
      sectionSubtitle: 'Setiap kolom dipindai tipe datanya, tingkat kelengkapan, anomali, dan sebaran statistiknya.',
      searchPlaceholder: 'Cari nama kolom...',
      filters: {
        all: 'Semua kolom',
        issues: 'Bermasalah',
        numeric: 'Numerik',
        categorical: 'Kategori / Teks',
        date: 'Tanggal',
      },
      sortLabel: 'Urutkan',
      sortOptions: {
        original: 'Urutan asli',
        issuesDesc: 'Masalah terbanyak',
        missingDesc: 'Kosong tertinggi',
        nameAsc: 'Nama (A–Z)',
      },
      showingCount: (shown, total) => `Menampilkan ${shown} dari ${total} kolom`,
      emptyFilter: 'Tidak ada kolom yang cocok dengan pencarian atau filter aktif.',
      typeLabels: {
        numeric: 'Numerik',
        currency_numeric: 'Mata Uang / Format',
        date: 'Tanggal',
        categorical: 'Kategori',
        text: 'Teks',
        empty: 'Kosong',
      },
      card: {
        completeness: 'Terisi',
        missing: 'Kosong',
        unique: 'Unik',
        zeros: 'Nilai 0',
        negatives: 'Negatif',
        outliers: 'Outlier',
        mismatch: 'Tipe Salah',
        whitespace: 'Spasi',
        formattedCurrency: 'Berformat',
        cleanBadge: 'Bebas anomali',
        distributionTitle: 'Distribusi (Kuartil Tukey)',
        iqrFenceLabel: 'Batas IQR 1.5x',
        iqrInsufficient: 'Butuh >= 6 nilai bervariasi untuk batas IQR',
        topValuesTitle: 'Nilai paling sering muncul',
        noValues: 'Semua sel di kolom ini kosong.',
        statMin: 'Min',
        statQ1: 'Q1',
        statMedian: 'Median',
        statMean: 'Rata-rata',
        statQ3: 'Q3',
        statMax: 'Maks',
        statStd: 'Std',
        inspectInGrid: 'Cek di Tabel X-Ray',
      },
    },
    xray: {
      sectionTitle: 'Tabel Data X-Ray Interaktif',
      sectionSubtitle:
        'Klik sel mana saja untuk memeriksa nilai mentah, jenis anomali, dan batas statistik IQR 1.5x.',
      searchPlaceholder: 'Cari baris atau isi sel...',
      allColumnsOption: 'Semua kolom',
      columnFilterLabel: 'Kolom',
      rowsPerPageLabel: 'Baris',
      highlightToggle: 'Sorotan X-Ray',
      filters: {
        all: 'Semua baris',
        issues: 'Bermasalah',
        missing: 'Kosong',
        outlier: 'Outlier',
        zeroNeg: '0 / Negatif',
        mismatch: 'Tipe Salah',
        duplicate: 'Duplikat',
      },
      badges: {
        missing: 'NULL',
        outlier: 'OUTLIER',
        zero: 'ZERO',
        negative: 'NEG',
        mismatch: 'TIPE',
        duplicate: 'DUP',
        emptyBlank: 'kosong',
      },
      inspector: {
        rowLabel: 'Baris',
        rawValueLabel: 'Nilai mentah',
        issuesLabel: 'Diagnosa',
        cleanCell: 'Sel bersih — tidak ada anomali terdeteksi.',
        duplicateOfRow: (originRow) => `Duplikat persis dari Baris #${originRow}`,
        iqrRangeNote: (lower, upper) => `Di luar batas IQR 1.5x [${lower}, ${upper}]`,
        whitespaceNote: 'Mengandung spasi awal/akhir atau spasi ganda',
        hintClickCell: 'Tip: klik sel yang tersorot untuk melihat nilai mentah dan batas statistiknya.',
        closeAria: 'Tutup inspektor sel',
      },
      pagination: {
        showing: (from, to, filtered, total) =>
          filtered === total
            ? `Menampilkan ${from.toLocaleString()}–${to.toLocaleString()} dari ${total.toLocaleString()} baris`
            : `Menampilkan ${from.toLocaleString()}–${to.toLocaleString()} dari ${filtered.toLocaleString()} cocok (${total.toLocaleString()} total)`,
        pageOf: (page, totalPages) => `Hal ${page.toLocaleString()} / ${totalPages.toLocaleString()}`,
        prev: 'Sebelumnya',
        next: 'Berikutnya',
      },
      emptyState: 'Tidak ada baris yang cocok dengan filter atau pencarian aktif.',
      sortAscTitle: 'Urutkan naik',
      sortDescTitle: 'Urutkan turun',
      sortClearTitle: 'Kembalikan urutan asli',
    },
    pipeline: {
      sectionTitle: 'Builder Pipeline Preprocessing',
      sectionSubtitle:
        'Susun langkah pembersihan dan fitur ML secara berurutan. Setiap perubahan langsung menghitung ulang Health Score tanpa merusak data mentah.',
      composerTitle: 'Tambah langkah',
      groupCleaning: 'Pembersihan Data',
      groupMl: 'Fitur ML',
      operationLabel: 'Jenis aksi',
      targetColumnLabel: 'Kolom target',
      allColumnsOption: 'Semua kolom',
      strategyLabel: 'Strategi',
      customValueLabel: 'Nilai pengganti kustom',
      customValuePlaceholder: 'Mis. Tidak diketahui atau 0',
      iqrFactorLabel: 'Pengali IQR',
      maxCategoriesLabel: 'Maks. kolom One-Hot',
      selectColumnsHint: 'Pilih satu atau lebih kolom (minimal 1 kolom harus tersisa):',
      subsetOptionalHint: 'Subset kolom opsional (kosongkan untuk cek seluruh kolom per baris):',
      noNumericColumns: 'Tidak ada kolom numerik terdeteksi pada dataset saat ini.',
      noCategoricalColumns: 'Tidak ada kolom kategori atau teks terdeteksi.',
      addStepCta: 'Tambahkan ke pipeline',
      suggestionsTitle: 'Rekomendasi cepat (berdasarkan masalah yang tersisa)',
      suggestionsEmpty: 'Tidak ada masalah pembersihan mencolok tersisa — dataset sudah rapi.',
      recipeTitle: 'Resep pipeline aktif',
      stepCountLabel: (active, total) => `${active} aktif · ${total} total`,
      undoBtn: 'Undo',
      clearAllBtn: 'Hapus semua',
      emptyRecipeTitle: 'Belum ada langkah preprocessing',
      emptyRecipeHint:
        'Klik salah satu rekomendasi cepat di atas atau atur langkah manual di panel kiri. Setiap langkah bisa dijeda, diubah urutannya, atau di-undo kapan saja.',
      previewInXRay: 'Cek hasil bersih di Tabel X-Ray',
      beforeAfterTitle: 'Dampak Sebelum → Sesudah',
      metricScore: 'Health Score',
      metricRows: 'Baris',
      metricCols: 'Kolom',
      metricMissing: 'Kosong',
      metricOutliers: 'Outlier',
      metricZeroNeg: '0 / Negatif',
      metricDuplicates: 'Duplikat',
      stepPaused: 'Dijeda',
      stepNoChange: 'Tidak ada sel/baris berubah',
      impactCells: (n) => `${n.toLocaleString()} sel diubah`,
      impactRowsRemoved: (n) => `−${n.toLocaleString()} baris`,
      impactColsAdded: (n) => `+${n} kolom`,
      impactColsRemoved: (n) => `−${n} kolom`,
      toggleEnableAria: 'Aktifkan langkah',
      togglePauseAria: 'Jeda langkah',
      moveUpAria: 'Geser langkah ke atas',
      moveDownAria: 'Geser langkah ke bawah',
      removeStepAria: 'Hapus langkah',
      operations: {
        drop_duplicates: 'Hapus baris duplikat',
        handle_missing: 'Tangani nilai kosong (Missing)',
        handle_outliers: 'Tangani outlier IQR',
        handle_zeros_negatives: 'Tangani nilai 0 & negatif',
        clean_text_types: 'Rapikan teks, mata uang, tanggal & HP',
        drop_columns: 'Hapus kolom',
        scale_numeric: 'Scaling kolom numerik (ML)',
        encode_categorical: 'Encoding kolom kategori (ML)',
      },
      strategies: {
        drop_rows: 'Hapus baris kosong',
        fill_mean: 'Isi dengan Rata-rata (Mean)',
        fill_median: 'Isi dengan Median',
        fill_mode: 'Isi dengan Modus (terbanyak)',
        fill_custom: 'Isi dengan nilai kustom',
        cap_iqr: 'Cap / Winsorize ke batas IQR',
        flag_column: 'Tambah kolom penanda (_is_outlier)',
        abs_negative: 'Ubah negatif jadi positif (Absolut)',
        replace_zero_median: 'Ganti 0 dengan median non-nol',
        replace_zero_null: 'Ganti 0 menjadi sel kosong (null)',
        drop_negative_rows: 'Hapus baris bernilai negatif',
        drop_zero_rows: 'Hapus baris bernilai 0',
        trim_whitespace: 'Pangkas spasi awal/akhir & ganda',
        parse_currency_numeric: 'Ubah mata uang ($ / Rp) ke angka murni',
        standardize_date_iso: 'Standarkan tanggal ke YYYY-MM-DD',
        normalize_phone_id: 'Normalisasi no. HP Indonesia (+628...)',
        title_case: 'Ubah ke Title Case',
        lowercase: 'Ubah ke huruf kecil (lowercase)',
        uppercase: 'Ubah ke HURUF BESAR (UPPERCASE)',
        minmax: 'Min-Max Scaling [0, 1]',
        zscore: 'Z-Score Standardization (mean 0, std 1)',
        label: 'Label Encoding (0, 1, 2...)',
        onehot: 'One-Hot Encoding (kolom 0/1)',
      },
      suggestionLabels: {
        dropDuplicates: (count) => `Hapus ${count.toLocaleString()} baris duplikat`,
        trimWhitespace: (count) => `Rapikan spasi (${count.toLocaleString()} sel)`,
        parseCurrency: (col) => `Ubah mata uang di ${col}`,
        standardizeDate: (col) => `Standarkan tanggal di ${col}`,
        normalizePhone: (col) => `Normalisasi HP ID di ${col}`,
        fillMissingMedian: (col) => `Isi kosong di ${col} (Median)`,
        fillMissingMode: (col) => `Isi kosong di ${col} (Modus)`,
        capOutliers: (col) => `Cap outlier IQR di ${col}`,
        absNegatives: (col) => `Positifkan negatif di ${col}`,
      },
    },
    exportCenter: {
      sectionTitle: 'Pusat Ekspor & Skrip Python',
      sectionSubtitle:
        'Unduh dataset bersih dalam format CSV atau Excel sekaligus skrip pandas otomatis dan laporan audit.',
      readySummary: (rows, cols, steps) =>
        `Siap diekspor: ${rows.toLocaleString()} baris × ${cols} kolom (${steps} langkah aktif)`,
      noStepsHint:
        'Belum ada langkah pipeline aktif — ekspor sekarang akan mengunduh dataset saat ini apa adanya.',
      dataFilesTitle: 'Unduh data bersih & resep',
      csvCardTitle: 'CSV / TSV Bersih',
      csvCardDesc:
        'File teks standar RFC-4180. Aktifkan UTF-8 BOM agar dibuka rapi di Microsoft Excel tanpa karakter berantakan.',
      delimiterLabel: 'Pemisah',
      bomLabel: 'Sertakan UTF-8 BOM (ramah Excel)',
      downloadCsvBtn: 'Unduh .csv',
      xlsxCardTitle: 'Workbook Excel Bersih (.xlsx)',
      xlsxCardDesc:
        'File Excel siap pakai dengan header tebal, nilai angka otomatis terjaga, dan lebar kolom rapi.',
      downloadXlsxBtn: 'Unduh .xlsx',
      exportingBtn: 'Membuat .xlsx...',
      xlsxError: 'Gagal membuat file .xlsx di browser ini.',
      recipeCardTitle: 'Resep Pipeline & Audit (.json)',
      recipeCardDesc:
        'Simpan daftar langkah berurutan dan metrik Sebelum → Sesudah untuk dokumentasi proyek.',
      downloadJsonBtn: 'Unduh .json',
      codeTabPython: 'Skrip Python (pandas)',
      codeTabAudit: 'Laporan Audit (.md)',
      copyBtn: 'Salin',
      copiedBtn: 'Tersalin',
      downloadPyBtn: 'Unduh .py',
      downloadMdBtn: 'Unduh .md',
      pythonNote: 'Tinggal tempel ke Google Colab atau Jupyter Notebook untuk mengulang semua langkah.',
      auditNote: 'Ringkasan metrik mentah vs bersih — siap dilampirkan di laporan atau bab metodologi skripsi.',
    },
    history: {
      sectionTitle: 'Lanjutkan sesi lokal sebelumnya',
      sectionSubtitle:
        'Tersimpan otomatis di IndexedDB browser — file dan resep pipeline tidak pernah dikirim ke server.',
      drawerTitle: 'Riwayat Sesi Lokal',
      drawerSubtitle: 'Tersimpan privat di browsermu (IndexedDB)',
      emptyTitle: 'Belum ada sesi tersimpan',
      emptyHint: 'Unggah file atau buka sampel kotor, progresmu akan otomatis tercatat di sini.',
      resumeCta: 'Lanjutkan',
      activeBadge: 'Aktif',
      stepsBadge: (count) => `${count} langkah`,
      scoreDiff: (before, after) => (before === after ? `Skor ${after}` : `Skor ${before} → ${after}`),
      clearAllBtn: 'Hapus semua',
      deleteAria: 'Hapus sesi tersimpan',
      closeAria: 'Tutup panel riwayat',
      justNow: 'Baru saja',
      minutesAgo: (m) => `${m} mnt lalu`,
      hoursAgo: (h) => `${h} jam lalu`,
      daysAgo: (d) => `${d} hari lalu`,
    },
    comingSoon: {
      xrayTitle: 'Tabel Data X-Ray Interaktif — Hadir di PR #3',
      xrayDesc:
        'Sorotan warna langsung per sel (NULL, ZERO/NEG, OUTLIER IQR beserta tooltip batasnya, TYPE MISMATCH, dan baris DUPLIKAT) dengan paginasi cepat dan filter masalah.',
      pipelineTitle: 'Pipeline Preprocessing Undoable — Hadir di PR #4',
      pipelineDesc:
        'Susun resep langkah pembersihan (missing, outlier, nilai 0/negatif, mata uang/tanggal/HP ID, scaling, encoding) yang bisa di-toggle/undo dengan perbandingan skor Sebelum -> Sesudah.',
      exportTitle: 'Pusat Ekspor, Kode Python & Riwayat Lokal — Hadir di PR #5',
      exportDesc:
        'Unduh CSV/XLSX bersih, salin skrip Python pandas otomatis, laporan audit EN/ID, dan lanjutkan dataset sebelumnya lewat IndexedDB lokal.',
      backToProfiler: 'Kembali ke Profil Kolom',
    },
    footer: {
      localNote: 'PrepLab berjalan 100% di browser. Tidak ada data yang dikirim ke server.',
      prNote: 'PrepLab v1.0 · Open-Source Data Studio',
    },
  },
};
