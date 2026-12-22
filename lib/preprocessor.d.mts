import type { DatasetProfile, RawDataset } from './profiler.d.mts';

export type PipelineStepType =
  | 'drop_duplicates'
  | 'handle_missing'
  | 'handle_outliers'
  | 'handle_zeros_negatives'
  | 'clean_text_types'
  | 'drop_columns'
  | 'scale_numeric'
  | 'encode_categorical';

export interface PipelineStep {
  id: string;
  type: PipelineStepType;
  enabled?: boolean;
  params?: Record<string, unknown>;
}

export interface StepExecutionSummary {
  id: string;
  type: PipelineStepType;
  skipped?: boolean;
  affectedCells: number;
  removedRows: number;
  addedColumns: number;
  removedColumns: number;
}

export interface PipelineRunResult {
  columns: string[];
  rows: string[][];
  stepResults: StepExecutionSummary[];
  beforeProfile: DatasetProfile;
  afterProfile: DatasetProfile;
}

export function normalizeIndonesianPhone(raw: unknown): string;
export function applyStep(
  dataset: RawDataset,
  step: PipelineStep
): { columns: string[]; rows: string[][]; summary: StepExecutionSummary };
export function runPipeline(
  rawDataset: RawDataset,
  steps?: PipelineStep[],
  options?: { beforeProfile?: DatasetProfile }
): PipelineRunResult;
