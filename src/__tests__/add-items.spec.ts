import { describe, expect, it } from 'vitest';
import { addItems, readItems } from '../utils/add-items';

const COURT_ADVISER =
  'Sudski savjetnik (u općinskim, upravnim, trgovačkim i županijskim sudovima)';

describe('readItems', () => {
  it('should read each word of a list with commas', () => {
    expect(readItems(' pilot, referent ,, ', [])).toEqual([
      'pilot',
      'referent'
    ]);
  });

  it('should keep a suggestion with commas in one piece', () => {
    expect(readItems(COURT_ADVISER, [COURT_ADVISER])).toEqual([COURT_ADVISER]);
  });

  it('should write a suggestion the way the list does', () => {
    expect(readItems('racunarstvo, pravo', ['Pravo', 'Računarstvo'])).toEqual([
      'Računarstvo',
      'Pravo'
    ]);
  });
});

describe('addItems', () => {
  it('should add only items that are not there yet', () => {
    expect(addItems(['nabava'], ['pilot', 'Nabava', 'Pilot'])).toEqual([
      'nabava',
      'pilot'
    ]);
  });
});
