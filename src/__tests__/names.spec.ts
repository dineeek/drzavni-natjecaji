import { describe, expect, it } from 'vitest';
import { toEmployerName } from '../utils/names';

describe('toEmployerName', () => {
  it.each([
    ['DRŽAVNI INSPEKTORAT', 'Državni inspektorat'],
    ['OPĆINSKI SUD U SLAVONSKOM BRODU', 'Općinski sud u Slavonskom Brodu'],
    ['ŽUPANIJSKI SUD U PULI - POLA', 'Županijski sud u Puli - Pola'],
    [
      'MINISTARSTVO FINANCIJA, POREZNA UPRAVA',
      'Ministarstvo financija, Porezna uprava'
    ],
    [
      'MINISTARSTVO MORA, PROMETA I INFRASTRUKTURE',
      'Ministarstvo mora, prometa i infrastrukture'
    ],
    ['VRHOVNI SUD REPUBLIKE HRVATSKE', 'Vrhovni sud Republike Hrvatske'],
    ['USTAVNI SUD RH', 'Ustavni sud RH'],
    [
      'VLADA REPUBLIKE HRVATSKE - URED  VLADE RH ZA UNUTARNJU REVIZIJU',
      'Vlada Republike Hrvatske - Ured Vlade RH za unutarnju reviziju'
    ],
    [
      'URED ZA SUZBIJANJE KORUPCIJE I ORGANIZIRANOG KRIMINALITETA -  USKOK',
      'Ured za suzbijanje korupcije i organiziranog kriminaliteta - USKOK'
    ],
    ['Zatvor u Puli-Pola', 'Zatvor u Puli-Pola']
  ])('should turn %s into %s', (name, employer) => {
    expect(toEmployerName(name)).toBe(employer);
  });
});
