import { describe, expect, it } from 'vitest';
import { getTodayInKolkata } from '../dateUtils.js';

describe('getTodayInKolkata', () => {
  it('returns the Asia/Kolkata calendar date around midnight UTC+05:30 boundaries', () => {
    expect(getTodayInKolkata(new Date('2026-12-25T18:29:59Z'))).toBe('2026-12-25');
    expect(getTodayInKolkata(new Date('2026-12-25T18:30:00Z'))).toBe('2026-12-26');
    expect(getTodayInKolkata(new Date('2026-12-31T18:30:00Z'))).toBe('2027-01-01');
  });
});
