import { describe, expect, it } from 'vitest';
import { parseJobs } from '../utils/parse-jobs';
import openJobs from './fixtures/open-jobs.json';

describe('parseJobs', () => {
  it('should keep every job of the response', () => {
    expect(parseJobs(openJobs)).toHaveLength(openJobs.Records.length);
  });

  it('should read the fields the popup shows', () => {
    const [record] = openJobs.Records;

    expect(parseJobs(openJobs)[0]).toMatchObject({
      code: record.SifraNatjecaja,
      title: record.RadnoMjestoNaziv,
      employer: record.DrzavnoTijeloNaziv,
      town: record.MjestoRada,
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
