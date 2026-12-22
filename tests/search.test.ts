import { describe, it, expect } from 'vitest';
import { normalizeSearch } from '@/lib/search';
describe('Ukrainian search normalization', () => {
  it('normalizes Ukrainian uppercase including Ґ, Є, І, Ї', () => { expect(normalizeSearch('  ГРЕЧКА Ґ Є І Ї  ')).toBe('гречка ґ є і ї'); });
  it('accepts equivalent apostrophes', () => { expect(normalizeSearch('М’ясо')).toBe(normalizeSearch("м'ясо")); });
});
