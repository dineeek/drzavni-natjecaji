import { describe, expect, it } from 'vitest';
import manifest from '../../manifest.config';

describe('manifest', () => {
  it('should ask only for storage, alarms and selekcija.gov.hr', () => {
    expect(manifest).toMatchObject({
      permissions: ['storage', 'alarms'],
      host_permissions: ['https://selekcija.gov.hr/*']
    });
  });
});
