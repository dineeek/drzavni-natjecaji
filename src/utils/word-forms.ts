import { toPlainText } from './plain-text';

const SHARED_PART = 0.65;
const MIN_SHARED_LETTERS = 4;

const getStem = (word: string): string =>
  word.slice(
    0,
    Math.max(MIN_SHARED_LETTERS, Math.ceil(word.length * SHARED_PART))
  );

export function hasSimilarWords(text: string, query: string): boolean {
  const textWords = toPlainText(text).split(' ');
  const stems = toPlainText(query).split(' ').map(getStem);

  return stems.every(stem => textWords.some(word => word.startsWith(stem)));
}
