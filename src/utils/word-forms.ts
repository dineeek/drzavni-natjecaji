import { toPlainText } from './plain-text';

const SHARED_PART = 0.65;
const MIN_SHARED_LETTERS = 4;
const ROMAN_NUMERAL = /^i{1,3}$/;
const MAX_ENDING_DIFFERENCE = 1;

type WordCheck = (word: string, queryWord: string) => boolean;

const getStem = (word: string): string =>
  word.slice(
    0,
    Math.max(MIN_SHARED_LETTERS, Math.ceil(word.length * SHARED_PART))
  );

const isSimilarWord: WordCheck = (word, queryWord) =>
  ROMAN_NUMERAL.test(queryWord)
    ? word === queryWord
    : word.startsWith(getStem(queryWord));

const isSameWord: WordCheck = (word, queryWord) =>
  isSimilarWord(word, queryWord) &&
  Math.abs(word.length - queryWord.length) <= MAX_ENDING_DIFFERENCE;

const isExactWord: WordCheck = (word, queryWord) => word === queryWord;

function hasEveryWord(text: string, query: string, fits: WordCheck): boolean {
  const words = toPlainText(text).split(' ');

  return toPlainText(query)
    .split(' ')
    .every(queryWord => words.some(word => fits(word, queryWord)));
}

export const hasSimilarWords = (text: string, query: string): boolean =>
  hasEveryWord(text, query, isSimilarWord);

export const hasSameWords = (text: string, query: string): boolean =>
  hasEveryWord(text, query, isSameWord);

export const hasExactWords = (text: string, query: string): boolean =>
  hasEveryWord(text, query, isExactWord);
