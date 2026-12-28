export const DEFAULT_PAY_BASE = 1035;

const PAY_BASE_RANGE = { min: 900, max: 3000 };

export function parsePayBase(text = ''): number {
  const payBase = Number(text.replaceAll(',', ''));

  if (!(payBase >= PAY_BASE_RANGE.min && payBase <= PAY_BASE_RANGE.max)) {
    throw new Error(`Unexpected pay base: ${text}`);
  }

  return payBase;
}

export const formatEuros = (amount: number, locale: string): string =>
  new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
    useGrouping: 'always'
  }).format(amount);

export const formatGrossPay = (
  coefficient: number,
  payBase: number,
  locale: string
): string => formatEuros(coefficient * payBase, locale);
