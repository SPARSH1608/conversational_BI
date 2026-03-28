import { recommend } from '../src/services/chart.service';

describe('recommend', () => {
  it('returns null for empty data', () => {
    expect(recommend(['value'], [])).toBeNull();
  });
  it('returns gauge for single numeric column', () => {
    expect(recommend(['revenue'], [{ revenue: 9999 }])).toBe('gauge');
  });
  it('returns pie for single categorical column', () => {
    expect(recommend(['category'], [{ category: 'Electronics' }])).toBe('pie');
  });
  it('returns line for date + numeric columns', () => {
    expect(recommend(['order_date', 'total'], [{ order_date: '2026-01-01', total: 100 }])).toBe('line');
  });
  it('returns bar for categorical + numeric columns', () => {
    expect(recommend(['product_name', 'revenue'], [{ product_name: 'Widget', revenue: 500 }])).toBe('bar');
  });
  it('returns table for 3+ columns', () => {
    expect(recommend(['id', 'name', 'total', 'date'], [{ id: 1, name: 'A', total: 100, date: '2026-01-01' }])).toBe('table');
  });
});
// Additional branch coverage: Date object and date+non-numeric
  it('returns line for Date object + numeric columns', () => {
    expect(recommend(['created_at', 'total'], [{ created_at: new Date(), total: 100 }])).toBe('line');
  });
  it('returns table for date + non-numeric second column', () => {
    expect(recommend(['order_date', 'name'], [{ order_date: '2026-01-01', name: 'Widget' }])).toBe('table');
  });
