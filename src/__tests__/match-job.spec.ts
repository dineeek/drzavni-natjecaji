import { describe, expect, it } from 'vitest';
import type { IJob } from '../models/job.model';
import type { IPreferences } from '../models/preferences.model';
import { isMatch } from '../utils/match-job';

const createJob = (changes: Partial<IJob> = {}): IJob => ({
  code: '1/N/26/1',
  title: 'informatički savjetnik',
  employer: 'Državni inspektorat',
  department: 'Odjel za informatiku',
  town: 'Rijeka',
  educationLevels: ['master'],
  studyFieldCodes: ['AEE4FC64-3ED2-437C-8EB3-633BFDE6DCEB'],
  payCoefficient: 2.05,
  isFixedTerm: false,
  deadline: '2027-01-02',
  url: 'https://selekcija.gov.hr',
  ...changes
});

const createPreferences = (
  changes: Partial<IPreferences> = {}
): IPreferences => ({
  towns: [],
  educationLevels: [],
  qualifications: [],
  keywords: [],
  showInternal: false,
  notify: false,
  ...changes
});

describe('isMatch', () => {
  it('should match nothing until a preference is set', () => {
    expect(isMatch(createJob(), createPreferences())).toBe(false);
  });

  it.each([
    ['Rijeka', 'Rijeka'],
    ['poreč', 'Poreč - Parenzo'],
    ['Porec', 'Poreč - Parenzo'],
    ['Imotski', 'Makarska/Imotski'],
    ['dakovo', 'Đakovo'],
    ['Zlatar Bistrica', 'Zlatar-Bistrica']
  ])('should find %s in the job town %s', (town, jobTown) => {
    expect(
      isMatch(
        createJob({ town: jobTown }),
        createPreferences({ towns: [town] })
      )
    ).toBe(true);
  });

  it('should not match a town that only starts the same', () => {
    expect(
      isMatch(
        createJob({ town: 'Krapina' }),
        createPreferences({ towns: ['Kra'] })
      )
    ).toBe(false);
  });

  it('should match a part of a word in the job title', () => {
    expect(
      isMatch(createJob(), createPreferences({ keywords: ['informatic'] }))
    ).toBe(true);
  });

  it.each([
    ['nabava', { department: 'Služba za javnu nabavu' }],
    ['porezna uprava', { employer: 'Ministarstvo financija, Porezna uprava' }],
    ['kuhar', { schoolQualification: 'Ugostiteljska struka - kuhar' }]
  ])('should find %s outside the job title: %o', (keyword, changes) => {
    const job = createJob({ title: 'Referent', ...changes });

    expect(isMatch(job, createPreferences({ keywords: [keyword] }))).toBe(true);
  });

  it.each(['ekonomist', 'upravni'])(
    'should not take a school that accepts almost everyone for %s',
    keyword => {
      const job = createJob({
        schoolQualification: 'upravne, ekonomske struke ili gimnazija'
      });

      expect(isMatch(job, createPreferences({ keywords: [keyword] }))).toBe(
        false
      );
    }
  );

  it.each(['inspektor', 'viši inspektor'])(
    'should not take the employer Državni inspektorat for an %s',
    keyword => {
      const job = createJob({
        title: 'Viši savjetnik',
        department: 'Pododsjek pismohrane'
      });

      expect(isMatch(job, createPreferences({ keywords: [keyword] }))).toBe(
        false
      );
    }
  );

  it('should not hide a job whose education level is unknown', () => {
    const job = createJob({ educationLevels: [] });

    expect(
      isMatch(job, createPreferences({ educationLevels: ['master'] }))
    ).toBe(true);
  });

  it('should need only one of several towns, levels and keywords', () => {
    const preferences = createPreferences({
      towns: ['Zagreb', 'Rijeka'],
      educationLevels: ['bachelor', 'master'],
      keywords: ['pravnik', 'savjetnik']
    });

    expect(isMatch(createJob(), preferences)).toBe(true);
  });

  it.each([
    { town: 'Split' },
    { educationLevels: ['secondary' as const] },
    { title: 'referent' },
    { studyFieldCodes: ['BB9FAEAF-F7EF-46CD-A9EF-4235EB07198D'] }
  ])('should reject a job that misses one preference: %o', changes => {
    const preferences = createPreferences({
      towns: ['Rijeka'],
      educationLevels: ['master'],
      qualifications: ['Pravo'],
      keywords: ['savjetnik']
    });

    expect(isMatch(createJob(), preferences)).toBe(true);
    expect(isMatch(createJob(changes), preferences)).toBe(false);
  });
});
