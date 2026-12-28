const PROPER_NAMES = [
  'Carinska uprava',
  'Državno izborno povjerenstvo',
  'Europske unije',
  'Europskim sudom',
  'Hrvatskog sabora',
  'Porezna uprava',
  'Republika Hrvatska',
  'Republike Hrvatske',
  'RH',
  'USKOK',
  'Vlade'
];
const PROPER_NAME_PATTERN = new RegExp(
  `(?<!\\p{L})(${PROPER_NAMES.join('|')})(?!\\p{L})`,
  'giu'
);
const PLACE_PATTERN = /(?<= u ).+$/;

export const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

export const toTitle = (name: string): string =>
  capitalize(name === name.toUpperCase() ? name.toLowerCase() : name);

const capitalizeWords = (text: string): string =>
  text.split(' ').map(capitalize).join(' ');

const toProperName = (text: string): string =>
  PROPER_NAMES.find(name => name.toLowerCase() === text.toLowerCase()) ?? text;

export function toEmployerName(name: string): string {
  if (name !== name.toUpperCase()) {
    return name;
  }

  return name
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(PLACE_PATTERN, capitalizeWords)
    .replace(PROPER_NAME_PATTERN, toProperName)
    .split(' - ')
    .map(capitalize)
    .join(' - ');
}
