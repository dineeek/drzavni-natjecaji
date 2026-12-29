import { describe, expect, it } from 'vitest';
import { hasSimilarWords } from '../utils/word-forms';

describe('hasSimilarWords', () => {
  it.each([
    ['informatika', 'Informatički savjetnik'],
    ['informatičar', 'Informatički tehničar'],
    ['info', 'Informatički tehničar'],
    ['ekonomist', 'Dipl. ekonom'],
    ['savjetnica', 'Viši savjetnik'],
    ['policija', 'Policijski tehničar'],
    ['viši inspektor', 'Inspektor - viši'],
    ['Poreznik - I. vrste', 'Poreznik - I. vrste - vježbenik/ica'],
    ['', 'Referent']
  ])('should find "%s" in "%s"', (query, text) => {
    expect(hasSimilarWords(text, query)).toBe(true);
  });

  it.each([
    ['pravnik', 'Pravosudni policajac'],
    ['informatika', 'Savjetnik za informacijske sustave'],
    ['viši inspektor', 'Inspektor'],
    ['it', 'Voditelj odjela'],
    ['vozač', 'Voditelj odjela'],
    ['Poreznik - I. vrste', 'Poreznik - II. vrste'],
    ['Poreznik - I. vrste', 'Poreznik - III. vrste']
  ])('should not find "%s" in "%s"', (query, text) => {
    expect(hasSimilarWords(text, query)).toBe(false);
  });
});
