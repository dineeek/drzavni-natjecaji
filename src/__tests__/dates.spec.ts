import { describe, expect, it } from 'vitest';
import { addDays, formatDay, getDaysLeft, getToday } from '../utils/dates';

describe('dates', () => {
  it('should use the Croatian day after midnight in Zagreb', () => {
    expect(getToday(new Date('2027-01-01T23:30:00Z'))).toBe('2027-01-02');
  });

  it('should move a day across the new year', () => {
    expect(addDays('2027-01-02', -3)).toBe('2026-12-30');
  });

  it('should write a Croatian date without leading zeros', () => {
    expect(formatDay('2027-01-02', 'hr')).toBe('2. 1.');
    expect(formatDay('2027-01-02', 'en')).toBe('Jan 2');
  });

  it('should count the days left until the deadline', () => {
    expect(getDaysLeft('2027-01-02', '2026-12-28')).toBe(5);
    expect(getDaysLeft('2027-01-02', '2027-01-02')).toBe(0);
  });
});
