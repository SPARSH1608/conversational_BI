import { ChartType } from '../types';

function isNumeric(val: unknown): boolean {
  return typeof val === 'number';
}

function isDateLike(val: unknown): boolean {
  if (val instanceof Date) return true;
  if (typeof val === 'string') return /^\d{4}-\d{2}-\d{2}/.test(val);
  return false;
}

export function recommend(
  columns: string[],
  data: Record<string, unknown>[]
): ChartType {
  if (data.length === 0) return null;

  if (columns.length === 1) {
    const val = data[0][columns[0]];
    return isNumeric(val) ? 'gauge' : 'pie';
  }

  if (columns.length === 2) {
    const v0 = data[0][columns[0]];
    const v1 = data[0][columns[1]];

    if ((isDateLike(v0) && isNumeric(v1)) || (isDateLike(v1) && isNumeric(v0))) {
      return 'line';
    }
    if (isNumeric(v0) || isNumeric(v1)) return 'bar';
  }

  return 'table';
}
