import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { DatasetProfile } from '../../lib/profiler.d.mts';
import type {
  PipelineRunResult,
  PipelineStep,
  PipelineStepType,
  StepExecutionSummary,
} from '../../lib/preprocessor.d.mts';
import type { CopyDictionary } from '../i18n/copy.ts';

interface PipelineBuilderProps {
  steps: PipelineStep[];
  result: PipelineRunResult;
  canUndo: boolean;
  t: CopyDictionary;
  onAddStep: (step: Omit<PipelineStep, 'id'>) => void;
  onToggleStep: (id: string) => void;
  onRemoveStep: (id: string) => void;
  onMoveStep: (index: number, direction: -1 | 1) => void;
  onUndo: () => void;
  onClearAll: () => void;
  onPreviewXRay: () => void;
}

interface QuickSuggestion {
  key: string;
  label: string;
  step: Omit<PipelineStep, 'id'>;
}

const PHONE_COLUMN_REGEX = /(phone|hp|telp|wa|whatsapp|mobile)/i;
const ID_PHONE_CELL_REGEX = /^(\+?62|0)8[\d\s-]{7,}$/;
const NON_ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function buildQuickSuggestions(
  afterProfile: DatasetProfile,
  afterRows: string[][],
  steps: PipelineStep[],
  t: CopyDictionary
): QuickSuggestion[] {
  const suggestions: QuickSuggestion[] = [];
  const hasEnabled = (predicate: (s: PipelineStep) => boolean) =>
    steps.some((s) => s.enabled !== false && predicate(s));

  if (afterProfile.totals.duplicates > 0) {
    suggestions.push({
      key: 'drop-dups',
      label: t.pipeline.suggestionLabels.dropDuplicates(afterProfile.totals.duplicates),
      step: { type: 'drop_duplicates', enabled: true, params: {} },
    });
  }

  if (afterProfile.totals.whitespace > 0) {
    suggestions.push({
      key: 'trim-ws',
      label: t.pipeline.suggestionLabels.trimWhitespace(afterProfile.totals.whitespace),
      step: {
        type: 'clean_text_types',
        enabled: true,
        params: { column: '__all__', operation: 'trim_whitespace' },
      },
    });
  }

  for (const col of afterProfile.columns) {
    if (col.formattedNumericCount > 0) {
      suggestions.push({
        key: `parse-currency-${col.name}`,
        label: t.pipeline.suggestionLabels.parseCurrency(col.name),
        step: {
          type: 'clean_text_types',
          enabled: true,
          params: { column: col.name, operation: 'parse_currency_numeric' },
        },
      });
    }

    if (
      col.inferredType === 'date' &&
      !hasEnabled(
        (s) =>
          s.type === 'clean_text_types' &&
          s.params?.column === col.name &&
          s.params?.operation === 'standardize_date_iso'
      )
    ) {
      const hasNonIso = afterRows.some((r) => {
        const val = String(r[col.index] ?? '').trim();
        return val !== '' && !NON_ISO_DATE_REGEX.test(val);
      });
      if (hasNonIso) {
        suggestions.push({
          key: `std-date-${col.name}`,
          label: t.pipeline.suggestionLabels.standardizeDate(col.name),
          step: {
            type: 'clean_text_types',
            enabled: true,
            params: { column: col.name, operation: 'standardize_date_iso' },
          },
        });
      }
    }

    if (
      (col.inferredType === 'text' || col.inferredType === 'categorical') &&
      !hasEnabled(
        (s) =>
          s.type === 'clean_text_types' &&
          s.params?.column === col.name &&
          s.params?.operation === 'normalize_phone_id'
      )
    ) {
      const samplePhoneHits = afterRows
        .slice(0, 40)
        .filter((r) => ID_PHONE_CELL_REGEX.test(String(r[col.index] ?? '').trim())).length;
      if (PHONE_COLUMN_REGEX.test(col.name) || samplePhoneHits >= 3) {
        const needsNorm = afterRows.some((r) => {
          const val = String(r[col.index] ?? '').trim();
          return ID_PHONE_CELL_REGEX.test(val) && !/^\+628\d{7,12}$/.test(val);
        });
        if (needsNorm) {
          suggestions.push({
            key: `norm-phone-${col.name}`,
            label: t.pipeline.suggestionLabels.normalizePhone(col.name),
            step: {
              type: 'clean_text_types',
              enabled: true,
              params: { column: col.name, operation: 'normalize_phone_id' },
            },
          });
        }
      }
    }

    if (col.missingCount > 0) {
      const isNum = col.inferredType === 'numeric' || col.inferredType === 'currency_numeric';
      suggestions.push({
        key: `fill-missing-${col.name}`,
        label: isNum
          ? t.pipeline.suggestionLabels.fillMissingMedian(col.name)
          : t.pipeline.suggestionLabels.fillMissingMode(col.name),
        step: {
          type: 'handle_missing',
          enabled: true,
          params: { column: col.name, strategy: isNum ? 'fill_median' : 'fill_mode' },
        },
      });
    }

    if (col.outlierCount > 0) {
      suggestions.push({
        key: `cap-outliers-${col.name}`,
        label: t.pipeline.suggestionLabels.capOutliers(col.name),
        step: {
          type: 'handle_outliers',
          enabled: true,
          params: { column: col.name, strategy: 'cap_iqr', factor: 1.5 },
        },
      });
    }

    if (col.negativeCount > 0) {
      suggestions.push({
        key: `abs-neg-${col.name}`,
        label: t.pipeline.suggestionLabels.absNegatives(col.name),
        step: {
          type: 'handle_zeros_negatives',
          enabled: true,
          params: { column: col.name, strategy: 'abs_negative' },
        },
      });
    }
  }

  return suggestions.slice(0, 8);
}

function describeStepParams(step: PipelineStep, t: CopyDictionary): string {
  const p = step.params || {};
  const col = typeof p.column === 'string' ? p.column : '__all__';
  const colDisplay = col === '__all__' ? t.pipeline.allColumnsOption : col;
  const s = t.pipeline.strategies;

  switch (step.type) {
    case 'drop_duplicates': {
      const cols = Array.isArray(p.columns) ? (p.columns as string[]) : [];
      return cols.length > 0 ? cols.join(', ') : t.pipeline.allColumnsOption;
    }
    case 'handle_missing': {
      const strat = String(p.strategy || 'drop_rows') as keyof typeof s;
      const custom =
        strat === 'fill_custom' ? ` ("${String(p.customValue ?? 'Unknown')}")` : '';
      return `${colDisplay} · ${s[strat] || strat}${custom}`;
    }
    case 'handle_outliers': {
      const strat = String(p.strategy || 'cap_iqr') as keyof typeof s;
      const factor = Number(p.factor) > 0 ? Number(p.factor) : 1.5;
      return `${colDisplay} · ${s[strat] || strat} (${factor}×)`;
    }
    case 'handle_zeros_negatives': {
      const strat = String(p.strategy || 'abs_negative') as keyof typeof s;
      return `${colDisplay} · ${s[strat] || strat}`;
    }
    case 'clean_text_types': {
      const op = String(p.operation || 'trim_whitespace') as keyof typeof s;
      return `${colDisplay} · ${s[op] || op}`;
    }
    case 'drop_columns': {
      const cols = Array.isArray(p.columns) ? (p.columns as string[]) : [];
      return cols.join(', ');
    }
    case 'scale_numeric': {
      const method = String(p.method || 'minmax') as keyof typeof s;
      return `${colDisplay} · ${s[method] || method}`;
    }
    case 'encode_categorical': {
      const method = String(p.method || 'label') as keyof typeof s;
      const extra =
        method === 'onehot' && p.maxCategories ? ` (max ${String(p.maxCategories)})` : '';
      return `${colDisplay} · ${s[method] || method}${extra}`;
    }
    default:
      return '';
  }
}

export function PipelineBuilder({
  steps,
  result,
  canUndo,
  t,
  onAddStep,
  onToggleStep,
  onRemoveStep,
  onMoveStep,
  onUndo,
  onClearAll,
  onPreviewXRay,
}: PipelineBuilderProps) {
  const { beforeProfile, afterProfile, stepResults, columns: currentColumns, rows: currentRows } =
    result;

  const numericColumns = useMemo(
    () =>
      afterProfile.columns.filter(
        (c) => c.inferredType === 'numeric' || c.inferredType === 'currency_numeric'
      ),
    [afterProfile.columns]
  );

  const categoricalColumns = useMemo(
    () =>
      afterProfile.columns.filter(
        (c) => c.inferredType === 'categorical' || c.inferredType === 'text'
      ),
    [afterProfile.columns]
  );

  // Composer form state
  const [opType, setOpType] = useState<PipelineStepType>('handle_missing');
  const [targetCol, setTargetCol] = useState<string>('__all__');
  const [missingStrategy, setMissingStrategy] = useState<string>('fill_median');
  const [customFillValue, setCustomFillValue] = useState<string>('Unknown');
  const [outlierStrategy, setOutlierStrategy] = useState<string>('cap_iqr');
  const [iqrFactor, setIqrFactor] = useState<string>('1.5');
  const [zeroNegStrategy, setZeroNegStrategy] = useState<string>('abs_negative');
  const [cleanOp, setCleanOp] = useState<string>('trim_whitespace');
  const [scaleMethod, setScaleMethod] = useState<string>('minmax');
  const [encodeMethod, setEncodeMethod] = useState<string>('label');
  const [maxCategories, setMaxCategories] = useState<string>('12');
  const [selectedCols, setSelectedCols] = useState<string[]>([]);

  // Keep targetCol valid whenever opType or current columns change
  useEffect(() => {
    if (opType === 'handle_missing') {
      if (targetCol !== '__all__' && !currentColumns.includes(targetCol)) {
        setTargetCol('__all__');
      }
      return;
    }

    if (opType === 'clean_text_types') {
      if (targetCol !== '__all__' && !currentColumns.includes(targetCol)) {
        setTargetCol('__all__');
      }
      return;
    }

    if (
      opType === 'handle_outliers' ||
      opType === 'handle_zeros_negatives' ||
      opType === 'scale_numeric'
    ) {
      const valid = numericColumns.some((c) => c.name === targetCol);
      if (!valid) {
        setTargetCol(numericColumns[0]?.name || '');
      }
      return;
    }

    if (opType === 'encode_categorical') {
      const valid = categoricalColumns.some((c) => c.name === targetCol);
      if (!valid) {
        setTargetCol(categoricalColumns[0]?.name || '');
      }
      return;
    }

    if (opType === 'drop_columns' || opType === 'drop_duplicates') {
      setSelectedCols((prev) => prev.filter((c) => currentColumns.includes(c)));
    }
  }, [opType, currentColumns, numericColumns, categoricalColumns, targetCol]);

  const suggestions = useMemo(
    () => buildQuickSuggestions(afterProfile, currentRows, steps, t),
    [afterProfile, currentRows, steps, t]
  );

  const toggleSelectedColumn = (colName: string) => {
    setSelectedCols((prev) =>
      prev.includes(colName) ? prev.filter((c) => c !== colName) : [...prev, colName]
    );
  };

  const canSubmitComposer = (() => {
    if (
      opType === 'handle_outliers' ||
      opType === 'handle_zeros_negatives' ||
      opType === 'scale_numeric'
    ) {
      return Boolean(targetCol && numericColumns.some((c) => c.name === targetCol));
    }
    if (opType === 'encode_categorical') {
      return Boolean(targetCol && categoricalColumns.some((c) => c.name === targetCol));
    }
    if (opType === 'drop_columns') {
      return selectedCols.length > 0 && selectedCols.length < currentColumns.length;
    }
    return true;
  })();

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitComposer) return;

    switch (opType) {
      case 'drop_duplicates':
        onAddStep({
          type: 'drop_duplicates',
          enabled: true,
          params: selectedCols.length > 0 ? { columns: [...selectedCols] } : {},
        });
        setSelectedCols([]);
        break;

      case 'handle_missing':
        onAddStep({
          type: 'handle_missing',
          enabled: true,
          params: {
            column: targetCol || '__all__',
            strategy: missingStrategy,
            ...(missingStrategy === 'fill_custom' ? { customValue: customFillValue } : {}),
          },
        });
        break;

      case 'handle_outliers': {
        const parsedFactor = Number(iqrFactor);
        onAddStep({
          type: 'handle_outliers',
          enabled: true,
          params: {
            column: targetCol,
            strategy: outlierStrategy,
            factor: Number.isFinite(parsedFactor) && parsedFactor > 0 ? parsedFactor : 1.5,
          },
        });
        break;
      }

      case 'handle_zeros_negatives':
        onAddStep({
          type: 'handle_zeros_negatives',
          enabled: true,
          params: {
            column: targetCol,
            strategy: zeroNegStrategy,
          },
        });
        break;

      case 'clean_text_types':
        onAddStep({
          type: 'clean_text_types',
          enabled: true,
          params: {
            column: targetCol || '__all__',
            operation: cleanOp,
          },
        });
        break;

      case 'drop_columns':
        onAddStep({
          type: 'drop_columns',
          enabled: true,
          params: { columns: [...selectedCols] },
        });
        setSelectedCols([]);
        break;

      case 'scale_numeric':
        onAddStep({
          type: 'scale_numeric',
          enabled: true,
          params: { column: targetCol, method: scaleMethod },
        });
        break;

      case 'encode_categorical': {
        const parsedMax = Math.max(2, Math.min(30, Math.round(Number(maxCategories) || 12)));
        onAddStep({
          type: 'encode_categorical',
          enabled: true,
          params: {
            column: targetCol,
            method: encodeMethod,
            ...(encodeMethod === 'onehot' ? { maxCategories: parsedMax } : {}),
          },
        });
        break;
      }
    }
  };

  const activeCount = steps.filter((s) => s.enabled !== false).length;
  const beforeZeroNeg = beforeProfile.totals.zeros + beforeProfile.totals.negatives;
  const afterZeroNeg = afterProfile.totals.zeros + afterProfile.totals.negatives;

  return (
    <section className="space-y-5">
      {/* Section Header */}
      <div>
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          {t.pipeline.sectionTitle}
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">{t.pipeline.sectionSubtitle}</p>
      </div>

      {/* Contextual Quick Recommendations */}
      <div className="studio-card p-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <Sparkles className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400" />
          <span>{t.pipeline.suggestionsTitle}</span>
        </div>

        {suggestions.length === 0 ? (
          <p className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{t.pipeline.suggestionsEmpty}</span>
          </p>
        ) : (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {suggestions.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onAddStep(item.step)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-teal-600/60 hover:bg-[var(--bg-surface)] dark:hover:border-teal-400/60"
              >
                <Plus className="h-3 w-3 text-teal-700 dark:text-teal-400" />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main 2-Column Builder Workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Step Composer */}
        <form onSubmit={handleComposerSubmit} className="studio-card h-fit space-y-4 p-5 lg:col-span-5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {t.pipeline.composerTitle}
          </h3>

          {/* Operation Selector */}
          <div className="space-y-1.5">
            <label
              htmlFor="pipeline-op-type"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              {t.pipeline.operationLabel}
            </label>
            <select
              id="pipeline-op-type"
              value={opType}
              onChange={(e) => setOpType(e.target.value as PipelineStepType)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
            >
              <optgroup label={t.pipeline.groupCleaning}>
                <option value="handle_missing">{t.pipeline.operations.handle_missing}</option>
                <option value="handle_outliers">{t.pipeline.operations.handle_outliers}</option>
                <option value="handle_zeros_negatives">
                  {t.pipeline.operations.handle_zeros_negatives}
                </option>
                <option value="clean_text_types">{t.pipeline.operations.clean_text_types}</option>
                <option value="drop_duplicates">{t.pipeline.operations.drop_duplicates}</option>
                <option value="drop_columns">{t.pipeline.operations.drop_columns}</option>
              </optgroup>
              <optgroup label={t.pipeline.groupMl}>
                <option value="scale_numeric">{t.pipeline.operations.scale_numeric}</option>
                <option value="encode_categorical">{t.pipeline.operations.encode_categorical}</option>
              </optgroup>
            </select>
          </div>

          {/* Dynamic Parameters per Operation */}
          {opType === 'handle_missing' && (
            <>
              <ColumnSelectField
                id="missing-col"
                label={t.pipeline.targetColumnLabel}
                value={targetCol}
                onChange={setTargetCol}
                columns={currentColumns}
                allowAll
                allLabel={t.pipeline.allColumnsOption}
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="missing-strategy"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {t.pipeline.strategyLabel}
                </label>
                <select
                  id="missing-strategy"
                  value={missingStrategy}
                  onChange={(e) => setMissingStrategy(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
                >
                  <option value="drop_rows">{t.pipeline.strategies.drop_rows}</option>
                  <option value="fill_median">{t.pipeline.strategies.fill_median}</option>
                  <option value="fill_mean">{t.pipeline.strategies.fill_mean}</option>
                  <option value="fill_mode">{t.pipeline.strategies.fill_mode}</option>
                  <option value="fill_custom">{t.pipeline.strategies.fill_custom}</option>
                </select>
              </div>

              {missingStrategy === 'fill_custom' && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="missing-custom"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    {t.pipeline.customValueLabel}
                  </label>
                  <input
                    id="missing-custom"
                    type="text"
                    value={customFillValue}
                    onChange={(e) => setCustomFillValue(e.target.value)}
                    placeholder={t.pipeline.customValuePlaceholder}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
                  />
                </div>
              )}
            </>
          )}

          {opType === 'handle_outliers' && (
            <>
              {numericColumns.length === 0 ? (
                <p className="rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-muted)]">
                  {t.pipeline.noNumericColumns}
                </p>
              ) : (
                <>
                  <ColumnSelectField
                    id="outlier-col"
                    label={t.pipeline.targetColumnLabel}
                    value={targetCol}
                    onChange={setTargetCol}
                    columns={numericColumns.map((c) => c.name)}
                  />

                  <div className="space-y-1.5">
                    <label
                      htmlFor="outlier-strategy"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {t.pipeline.strategyLabel}
                    </label>
                    <select
                      id="outlier-strategy"
                      value={outlierStrategy}
                      onChange={(e) => setOutlierStrategy(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
                    >
                      <option value="cap_iqr">{t.pipeline.strategies.cap_iqr}</option>
                      <option value="flag_column">{t.pipeline.strategies.flag_column}</option>
                      <option value="drop_rows">{t.pipeline.strategies.drop_rows}</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="iqr-factor"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {t.pipeline.iqrFactorLabel}
                    </label>
                    <input
                      id="iqr-factor"
                      type="number"
                      min={0.5}
                      max={5}
                      step="any"
                      value={iqrFactor}
                      onChange={(e) => setIqrFactor(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </>
              )}
            </>
          )}

          {opType === 'handle_zeros_negatives' && (
            <>
              {numericColumns.length === 0 ? (
                <p className="rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-muted)]">
                  {t.pipeline.noNumericColumns}
                </p>
              ) : (
                <>
                  <ColumnSelectField
                    id="zeroneg-col"
                    label={t.pipeline.targetColumnLabel}
                    value={targetCol}
                    onChange={setTargetCol}
                    columns={numericColumns.map((c) => c.name)}
                  />

                  <div className="space-y-1.5">
                    <label
                      htmlFor="zeroneg-strategy"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {t.pipeline.strategyLabel}
                    </label>
                    <select
                      id="zeroneg-strategy"
                      value={zeroNegStrategy}
                      onChange={(e) => setZeroNegStrategy(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
                    >
                      <option value="abs_negative">{t.pipeline.strategies.abs_negative}</option>
                      <option value="replace_zero_median">
                        {t.pipeline.strategies.replace_zero_median}
                      </option>
                      <option value="replace_zero_null">
                        {t.pipeline.strategies.replace_zero_null}
                      </option>
                      <option value="drop_negative_rows">
                        {t.pipeline.strategies.drop_negative_rows}
                      </option>
                      <option value="drop_zero_rows">{t.pipeline.strategies.drop_zero_rows}</option>
                    </select>
                  </div>
                </>
              )}
            </>
          )}

          {opType === 'clean_text_types' && (
            <>
              <ColumnSelectField
                id="clean-col"
                label={t.pipeline.targetColumnLabel}
                value={targetCol}
                onChange={setTargetCol}
                columns={currentColumns}
                allowAll
                allLabel={t.pipeline.allColumnsOption}
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="clean-op"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  {t.pipeline.strategyLabel}
                </label>
                <select
                  id="clean-op"
                  value={cleanOp}
                  onChange={(e) => setCleanOp(e.target.value)}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
                >
                  <option value="trim_whitespace">{t.pipeline.strategies.trim_whitespace}</option>
                  <option value="parse_currency_numeric">
                    {t.pipeline.strategies.parse_currency_numeric}
                  </option>
                  <option value="standardize_date_iso">
                    {t.pipeline.strategies.standardize_date_iso}
                  </option>
                  <option value="normalize_phone_id">
                    {t.pipeline.strategies.normalize_phone_id}
                  </option>
                  <option value="title_case">{t.pipeline.strategies.title_case}</option>
                  <option value="lowercase">{t.pipeline.strategies.lowercase}</option>
                  <option value="uppercase">{t.pipeline.strategies.uppercase}</option>
                </select>
              </div>
            </>
          )}

          {(opType === 'drop_duplicates' || opType === 'drop_columns') && (
            <div className="space-y-2">
              <p className="text-xs text-[var(--text-secondary)]">
                {opType === 'drop_columns'
                  ? t.pipeline.selectColumnsHint
                  : t.pipeline.subsetOptionalHint}
              </p>
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-2">
                {currentColumns.map((colName) => {
                  const checked = selectedCols.includes(colName);
                  return (
                    <label
                      key={colName}
                      className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs hover:bg-[var(--bg-surface)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectedColumn(colName)}
                        className="accent-teal-600"
                      />
                      <span className="truncate font-mono text-[var(--text-primary)]">{colName}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {opType === 'scale_numeric' && (
            <>
              {numericColumns.length === 0 ? (
                <p className="rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-muted)]">
                  {t.pipeline.noNumericColumns}
                </p>
              ) : (
                <>
                  <ColumnSelectField
                    id="scale-col"
                    label={t.pipeline.targetColumnLabel}
                    value={targetCol}
                    onChange={setTargetCol}
                    columns={numericColumns.map((c) => c.name)}
                  />
                  <div className="space-y-1.5">
                    <label
                      htmlFor="scale-method"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {t.pipeline.strategyLabel}
                    </label>
                    <select
                      id="scale-method"
                      value={scaleMethod}
                      onChange={(e) => setScaleMethod(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
                    >
                      <option value="minmax">{t.pipeline.strategies.minmax}</option>
                      <option value="zscore">{t.pipeline.strategies.zscore}</option>
                    </select>
                  </div>
                </>
              )}
            </>
          )}

          {opType === 'encode_categorical' && (
            <>
              {categoricalColumns.length === 0 ? (
                <p className="rounded-lg bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-muted)]">
                  {t.pipeline.noCategoricalColumns}
                </p>
              ) : (
                <>
                  <ColumnSelectField
                    id="encode-col"
                    label={t.pipeline.targetColumnLabel}
                    value={targetCol}
                    onChange={setTargetCol}
                    columns={categoricalColumns.map((c) => c.name)}
                  />
                  <div className="space-y-1.5">
                    <label
                      htmlFor="encode-method"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      {t.pipeline.strategyLabel}
                    </label>
                    <select
                      id="encode-method"
                      value={encodeMethod}
                      onChange={(e) => setEncodeMethod(e.target.value)}
                      className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
                    >
                      <option value="label">{t.pipeline.strategies.label}</option>
                      <option value="onehot">{t.pipeline.strategies.onehot}</option>
                    </select>
                  </div>

                  {encodeMethod === 'onehot' && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="max-cats"
                        className="block text-xs font-medium text-[var(--text-secondary)]"
                      >
                        {t.pipeline.maxCategoriesLabel}
                      </label>
                      <input
                        id="max-cats"
                        type="number"
                        min={2}
                        max={30}
                        step={1}
                        value={maxCategories}
                        onChange={(e) => setMaxCategories(e.target.value)}
                        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  )}
                </>
              )}
            </>
          )}

          <button
            type="submit"
            disabled={!canSubmitComposer}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-ink)] px-4 py-2 text-xs font-medium text-[var(--accent-ink-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.pipeline.addStepCta}</span>
          </button>
        </form>

        {/* Right: Before -> After Diff + Ordered Recipe Stack */}
        <div className="space-y-4 lg:col-span-7">
          {/* Before -> After Impact Comparison Strip */}
          <div className="studio-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                {t.pipeline.beforeAfterTitle}
              </h3>
              <button
                type="button"
                onClick={onPreviewXRay}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-teal-700 hover:underline dark:text-teal-400"
              >
                <span>{t.pipeline.previewInXRay}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              <DiffMetricCell
                label={t.pipeline.metricScore}
                before={beforeProfile.healthScore}
                after={afterProfile.healthScore}
                higherIsBetter
              />
              <DiffMetricCell
                label={t.pipeline.metricRows}
                before={beforeProfile.rowCount}
                after={afterProfile.rowCount}
              />
              <DiffMetricCell
                label={t.pipeline.metricCols}
                before={beforeProfile.colCount}
                after={afterProfile.colCount}
              />
              <DiffMetricCell
                label={t.pipeline.metricMissing}
                before={beforeProfile.totals.missing}
                after={afterProfile.totals.missing}
                lowerIsBetter
              />
              <DiffMetricCell
                label={t.pipeline.metricOutliers}
                before={beforeProfile.totals.outliers}
                after={afterProfile.totals.outliers}
                lowerIsBetter
              />
              <DiffMetricCell
                label={t.pipeline.metricZeroNeg}
                before={beforeZeroNeg}
                after={afterZeroNeg}
                lowerIsBetter
              />
              <DiffMetricCell
                label={t.pipeline.metricDuplicates}
                before={beforeProfile.totals.duplicates}
                after={afterProfile.totals.duplicates}
                lowerIsBetter
              />
            </div>
          </div>

          {/* Active Pipeline Recipe List */}
          <div className="studio-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {t.pipeline.recipeTitle}
                </h3>
                <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {t.pipeline.stepCountLabel(activeCount, steps.length)}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!canUndo}
                  onClick={onUndo}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Undo2 className="h-3 w-3" />
                  <span>{t.pipeline.undoBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={steps.length === 0}
                  onClick={onClearAll}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-rose-300 dark:hover:border-rose-900 dark:hover:bg-rose-950/40"
                >
                  <span>{t.pipeline.clearAllBtn}</span>
                </button>
              </div>
            </div>

            {steps.length === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-[var(--border-strong)] px-5 py-10 text-center">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {t.pipeline.emptyRecipeTitle}
                </p>
                <p className="mx-auto mt-1 max-w-md text-xs text-[var(--text-secondary)]">
                  {t.pipeline.emptyRecipeHint}
                </p>
              </div>
            ) : (
              <ol className="mt-4 space-y-2.5">
                {steps.map((step, idx) => {
                  const summary = stepResults[idx];
                  const isEnabled = step.enabled !== false;
                  return (
                    <li
                      key={step.id}
                      className={`rounded-xl border border-[var(--border-subtle)] p-3.5 transition-opacity ${
                        isEnabled
                          ? 'bg-[var(--bg-surface)]'
                          : 'bg-[var(--bg-subtle)]/50 opacity-60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-xs font-semibold text-[var(--text-primary)]">
                              {t.pipeline.operations[step.type]}
                            </span>
                            {!isEnabled && (
                              <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                                {t.pipeline.stepPaused}
                              </span>
                            )}
                          </div>

                          <p className="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
                            {describeStepParams(step, t)}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <StepImpactBadges summary={summary} isEnabled={isEnabled} t={t} />
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleStep(step.id)}
                            title={isEnabled ? t.pipeline.togglePauseAria : t.pipeline.toggleEnableAria}
                            aria-label={
                              isEnabled ? t.pipeline.togglePauseAria : t.pipeline.toggleEnableAria
                            }
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                          >
                            {isEnabled ? (
                              <Pause className="h-3.5 w-3.5" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => onMoveStep(idx, -1)}
                            title={t.pipeline.moveUpAria}
                            aria-label={t.pipeline.moveUpAria}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={idx === steps.length - 1}
                            onClick={() => onMoveStep(idx, 1)}
                            title={t.pipeline.moveDownAria}
                            aria-label={t.pipeline.moveDownAria}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onRemoveStep(step.id)}
                            title={t.pipeline.removeStepAria}
                            aria-label={t.pipeline.removeStepAria}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:border-rose-900 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function ColumnSelectField({
  id,
  label,
  value,
  onChange,
  columns,
  allowAll = false,
  allLabel = 'All columns',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  columns: string[];
  allowAll?: boolean;
  allLabel?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-[var(--text-secondary)]">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-teal-600 focus:outline-none"
      >
        {allowAll && <option value="__all__">{allLabel}</option>}
        {columns.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

function DiffMetricCell({
  label,
  before,
  after,
  higherIsBetter = false,
  lowerIsBetter = false,
}: {
  label: string;
  before: number;
  after: number;
  higherIsBetter?: boolean;
  lowerIsBetter?: boolean;
}) {
  const delta = after - before;
  const improved =
    (higherIsBetter && delta > 0) || (lowerIsBetter && delta < 0);
  const worsened =
    (higherIsBetter && delta < 0) || (lowerIsBetter && delta > 0);

  return (
    <div className="rounded-lg bg-[var(--bg-subtle)]/70 p-2.5 tabular-nums">
      <p className="truncate text-[10px] font-medium text-[var(--text-muted)]">{label}</p>
      <div className="mt-1 flex items-baseline gap-1 font-mono text-xs">
        {delta === 0 ? (
          <span className="font-semibold text-[var(--text-primary)]">
            {after.toLocaleString()}
          </span>
        ) : (
          <>
            <span className="text-[11px] text-[var(--text-muted)] line-through">
              {before.toLocaleString()}
            </span>
            <span
              className={`font-semibold ${
                improved
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : worsened
                    ? 'text-rose-700 dark:text-rose-400'
                    : 'text-[var(--text-primary)]'
              }`}
            >
              {after.toLocaleString()}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

function StepImpactBadges({
  summary,
  isEnabled,
  t,
}: {
  summary: StepExecutionSummary | undefined;
  isEnabled: boolean;
  t: CopyDictionary;
}) {
  if (!isEnabled || !summary || summary.skipped) {
    return null;
  }

  const pills: Array<{ text: string; tone: string }> = [];
  if (summary.affectedCells > 0) {
    pills.push({
      text: t.pipeline.impactCells(summary.affectedCells),
      tone: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300',
    });
  }
  if (summary.removedRows > 0) {
    pills.push({
      text: t.pipeline.impactRowsRemoved(summary.removedRows),
      tone: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
    });
  }
  if (summary.addedColumns > 0) {
    pills.push({
      text: t.pipeline.impactColsAdded(summary.addedColumns),
      tone: 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-300',
    });
  }
  if (summary.removedColumns > 0) {
    pills.push({
      text: t.pipeline.impactColsRemoved(summary.removedColumns),
      tone: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300',
    });
  }

  if (pills.length === 0) {
    return (
      <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
        {t.pipeline.stepNoChange}
      </span>
    );
  }

  return (
    <>
      {pills.map((pill) => (
        <span
          key={pill.text}
          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums ${pill.tone}`}
        >
          {pill.text}
        </span>
      ))}
    </>
  );
}
