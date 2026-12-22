export interface SampleDatasetMeta {
  id: string;
  fileName: string;
  title: {
    en: string;
    id: string;
  };
  description: {
    en: string;
    id: string;
  };
  csv: string;
}

export const SAMPLE_DATASETS: SampleDatasetMeta[];
