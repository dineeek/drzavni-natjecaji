import { describe, expect, it } from 'vitest';
import { formatGrossPay, parsePayBase } from '../utils/pay';

describe('pay', () => {
  it('should multiply the coefficient by the pay base', () => {
    expect(formatGrossPay(2.05, 1035, 'hr')).toBe('2.122\u00a0€');
  });

  it('should read the pay base as selekcija.gov.hr writes it', () => {
    expect(parsePayBase('1,035')).toBe(1035);
    expect(parsePayBase('1,004.87')).toBe(1004.87);
  });

  it.each(['1.035,00', '1 035', '', '103500', undefined])(
    'should refuse the pay base %s',
    text => {
      expect(() => parsePayBase(text)).toThrow('Unexpected pay base');
    }
  );
});
