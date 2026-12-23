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
            ? `Showing ${from}–${to} of ${total.toLocaleString()} rows`
            : `Showing ${from}–${to} of ${filtered.toLocaleString()} matching (${total.toLocaleString()} total)`,
        pageOf: (page, totalPages) => `Page ${page} / ${totalPages}`,
        prev: 'Prev',
        next: 'Next',
      },
      emptyState: 'No rows match your active filter or search query.',
      sortAscTitle: 'Sort ascending',
      sortDescTitle: 'Sort descending',
      sortClearTitle: 'Reset sort order',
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
      prNote: 'Week 4 · Open-Source Data Studio',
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
            ? `Menampilkan ${from}–${to} dari ${total.toLocaleString()} baris`
            : `Menampilkan ${from}–${to} dari ${filtered.toLocaleString()} cocok (${total.toLocaleString()} total)`,
        pageOf: (page, totalPages) => `Hal ${page} / ${totalPages}`,
        prev: 'Sebelumnya',
        next: 'Berikutnya',
      },
      emptyState: 'Tidak ada baris yang cocok dengan filter atau pencarian aktif.',
      sortAscTitle: 'Urutkan naik',
      sortDescTitle: 'Urutkan turun',
      sortClearTitle: 'Kembalikan urutan asli',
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
      prNote: 'Minggu 4 · Open-Source Data Studio',
    },
  },
};
