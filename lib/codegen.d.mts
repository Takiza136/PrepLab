import type { DatasetProfile } from './profiler.d.mts';
import type { PipelineStep } from './preprocessor.d.mts';

export function generatePandasScript(options?: {
  fileName?: string;
  delimiter?: string;
  steps?: PipelineStep[];
}): string;

export function generateAuditMarkdown(options: {
  fileName?: string;
  beforeProfile: DatasetProfile;
  afterProfile: DatasetProfile;
  steps?: PipelineStep[];
  lang?: 'en' | 'id';
}): string;
