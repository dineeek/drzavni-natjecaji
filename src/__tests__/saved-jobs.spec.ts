import { describe, expect, it } from 'vitest';
import { getReminders } from '../utils/saved-jobs';

describe('getReminders', () => {
  it('should remind three days and one day before the deadline and on the last day', () => {
    expect(getReminders('2027-01-02', '2026-12-28')).toEqual([
      '2026-12-30',
      '2027-01-01',
      '2027-01-02'
    ]);
  });

  it('should skip a reminder for a day that has come', () => {
    expect(getReminders('2027-01-02', '2027-01-01')).toEqual(['2027-01-02']);
    expect(getReminders('2027-01-02', '2027-01-02')).toEqual([]);
  });
});
