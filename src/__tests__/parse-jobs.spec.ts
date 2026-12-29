import { describe, expect, it } from 'vitest';
import { parseJobs } from '../utils/parse-jobs';
import openJobs from './fixtures/open-jobs.json';

const LAW = 'AEE4FC64-3ED2-437C-8EB3-633BFDE6DCEB';
const SOCIAL = '3176A070-2203-4A9F-BAAE-1FB0CE17B39C';
const TECHNICAL = '02DEFF29-EC10-4EAB-AC83-A7CF2982B391';

describe('parseJobs', () => {
  it('should keep every job of the response', () => {
    expect(parseJobs(openJobs)).toHaveLength(openJobs.Records.length);
  });

  it('should read the fields the popup shows', () => {
    const [record] = openJobs.Records;

    expect(parseJobs(openJobs)[0]).toMatchObject({
      code: record.SifraNatjecaja,
      title: 'Suradnik - vježbenik/ica',
      employer: 'Ministarstvo obrane',
      department: record.UstrojstvenaJedinicaNaziv,
      town: 'Zagreb',
      payCoefficient: record.Koeficijent * 0.9,
      deadline: '2027-01-02'
    });
  });

  it('should link to the official job page with dashes in the code', () => {
    const [record] = openJobs.Records;
    const [job] = parseJobs({
      Records: [{ ...record, SifraNatjecaja: '47053/N/26/3715' }]
    });

    expect(job.url).toBe(
      'https://selekcija.gov.hr/natjecaji/objavljeni-natjecaji/47053-N-26-3715'
    );
  });

  it('should link to the page of an internal ad', () => {
    const [record] = openJobs.Records;
    const [job] = parseJobs({
      Records: [
        {
          ...record,
          SifraNatjecaja: '21004/IO/26/2578',
          VrstaNatjecajaID: '9b2e8f5a-3c4d-4f7a-8b9f-12d3456e7a89'
        }
      ]
    });

    expect(job.isInternal).toBe(true);
    expect(job.url).toBe(
      'https://selekcija.gov.hr/interni-oglasi/objavljeni-interni-oglasi/21004-IO-26-2578'
    );
  });

  it('should tell a required field from a whole area', () => {
    const [record] = openJobs.Records;
    const [job] = parseJobs({
      Records: [{ ...record, Podrucje: `${SOCIAL},${TECHNICAL}`, Polje: LAW }]
    });

    expect(job.studyFieldCodes).toEqual([LAW]);
    expect(job.studyAreaCodes).toEqual([TECHNICAL]);
  });

  it('should not shout a department written in capitals', () => {
    const [record] = openJobs.Records;
    const [job] = parseJobs({
      Records: [{ ...record, UstrojstvenaJedinicaNaziv: 'SUDSKA PISARNICA' }]
    });

    expect(job.department).toBe('Sudska pisarnica');
  });

  it('should give a trainee 90 percent of the job coefficient', () => {
    const [record] = openJobs.Records;
    const [trainee, clerk] = parseJobs({
      Records: [
        { ...record, Koeficijent: 1.8, JeVjezbenik: true },
        { ...record, Koeficijent: 1.8, JeVjezbenik: false }
      ]
    });

    expect(trainee.payCoefficient).toBeCloseTo(1.62);
    expect(clerk.payCoefficient).toBe(1.8);
  });

  it.each([
    [4, 1],
    [20, 1],
    [null, 2],
    [undefined, 2]
  ])('should give %s working hours a coefficient of %d', (hours, expected) => {
    const [, record] = openJobs.Records;
    const [job] = parseJobs(
      { Records: [{ ...record, Koeficijent: 2 }] },
      new Map([[record.SifraNatjecaja, hours]])
    );

    expect(job.payCoefficient).toBe(expected);
    expect(job.workingHours).toBe(hours);
  });

  it('should not shout a title written in capitals', () => {
    const [record] = openJobs.Records;
    const [job] = parseJobs({
      Records: [{ ...record, RadnoMjestoNaziv: 'SUDAČKI VJEŽBENIK' }]
    });

    expect(job.title).toBe('Sudački vježbenik');
  });

  it('should trim the town', () => {
    const [record] = openJobs.Records;
    const [job] = parseJobs({
      Records: [{ ...record, MjestoRada: 'Rijeka ' }]
    });

    expect(job.town).toBe('Rijeka');
  });

  it.each([
    ['Razina 1., 2. ili 3. HKO-a (OŠ, NKV)', ['primary']],
    ['Razina 4.1 ili 4.2 HKO-a (KV, SSS)', ['vocational', 'secondary']],
    ['Razina 4.2 HKO-a (SSS)', ['secondary']],
    ['Razina 6.sv ili 6.st HKO-a (VŠS) ', ['bachelor']],
    ['Razina 7.1.st HKO-a\t(VSS)', ['master']],
    [
      'Razina 7.1.sv HKO-a (VSS), Razina 7.1.st HKO-a ili  7.1.sv HKO-a (VSS)',
      ['master']
    ],
    [
      'Razina 6.sv ili 6.st HKO-a (VŠS) , Razina 4.1 ili 4.2 HKO-a (KV, SSS)',
      ['bachelor', 'vocational', 'secondary']
    ]
  ])('should read the education levels of "%s"', (education, levels) => {
    const [record] = openJobs.Records;
    const [job] = parseJobs({
      Records: [{ ...record, StrucnaSprema: education }]
    });

    expect(job.educationLevels).toEqual(levels);
  });
});
