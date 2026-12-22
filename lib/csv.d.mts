export interface ParsedCsv {
  columns: string[];
  rows: string[][];
  delimiter: string;
}

export function detectDelimiter(text: string): string;
export function normalizeHeaders(rawHeaders: unknown[]): string[];
export function parseCsv(text: string, options?: { delimiter?: string }): ParsedCsv;
export function stringifyCsv(
  columns: string[],
  rows: unknown[][],
  options?: { delimiter?: string; bom?: boolean }
): string;
