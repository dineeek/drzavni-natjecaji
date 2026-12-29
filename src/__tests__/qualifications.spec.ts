import { describe, expect, it } from 'vitest';
import type { IJob } from '../models/job.model';
import { acceptsQualification } from '../utils/qualifications';

const LAW = 'AEE4FC64-3ED2-437C-8EB3-633BFDE6DCEB';
const SOCIAL_SCIENCES = '3176A070-2203-4A9F-BAAE-1FB0CE17B39C';

const createJob = (changes: Partial<IJob>): IJob => ({
  code: '1/N/26/1',
  title: 'Viši savjetnik',
  employer: 'Državni inspektorat',
  department: 'Služba nadzora',
  town: 'Rijeka',
  educationLevels: ['master'],
  payCoefficient: 2.05,
  isFixedTerm: false,
  deadline: '2027-01-02',
  url: 'https://selekcija.gov.hr',
  ...changes
});

describe('acceptsQualification', () => {
  it('should find a job by the required field of study', () => {
    const job = createJob({ studyFieldCodes: [LAW] });

    expect(acceptsQualification(job, 'pravo')).toBe(true);
    expect(acceptsQualification(job, 'Ekonomija')).toBe(false);
  });

  it('should find a job open to the whole area of a field', () => {
    const job = createJob({ studyAreaCodes: [SOCIAL_SCIENCES] });

    expect(acceptsQualification(job, 'Pravo')).toBe(true);
    expect(acceptsQualification(job, 'Sociologija')).toBe(true);
    expect(acceptsQualification(job, 'Strojarstvo')).toBe(false);
  });

  it.each([
    ['ekonomska struka', 'upravna, ekonomska ili birotehnička struka'],
    ['Gimnazija', 'gimnazija, ekonomske ili upravne struke'],
    ['kuhar', 'Ugostiteljska struka - kuhar'],
    ['ekonomska struka', 'gimnazija ili srednja strukovna škola'],
    ['ekonomska struka', 'Struka nije propisana.']
  ])('should find "%s" in "%s"', (qualification, schoolQualification) => {
    expect(
      acceptsQualification(createJob({ schoolQualification }), qualification)
    ).toBe(true);
  });

  it.each([
    ['medicinska struka', 'ekonomske ili upravne struke'],
    ['ekonomska struka', 'srednja strukovna škola - soboslikar'],
    ['ekonomska struka', 'strukovna škola ugostiteljske struke'],
    ['Ekonomija', 'ekonomske struke']
  ])('should not find "%s" in "%s"', (qualification, schoolQualification) => {
    expect(
      acceptsQualification(createJob({ schoolQualification }), qualification)
    ).toBe(false);
  });

  it('should not fail on a job saved by version 1.0.0', () => {
    expect(acceptsQualification(createJob({}), 'Pravo')).toBe(false);
  });
});
