import { describe, expect, it } from 'vitest';
import manifest from '../../manifest.config';

describe('manifest', () => {
  it('should ask a production user only for storage, alarms and selekcija.gov.hr', async () => {
    const production =
      typeof manifest === 'function'
        ? await manifest({ mode: 'production', command: 'build' })
        : manifest;

    expect(production).toMatchObject({
      permissions: ['storage', 'alarms'],
      optional_permissions: ['notifications'],
      host_permissions: ['https://selekcija.gov.hr/*']
    });
  });
});
