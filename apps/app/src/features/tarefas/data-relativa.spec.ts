import { describe, expect, it } from '@jest/globals';

import { dataRelativa } from './data-relativa';

describe('dataRelativa', () => {
  it.each([
    ['2026-11-30', 'hoje'],
    ['2026-12-01', 'amanhã'],
    ['2026-11-29', 'ontem'],
    ['2026-12-05', '05/12/2026'],
    ['2026-11-20', '20/11/2026'],
  ])('%s, vista de 30/11/2026, é "%s"', (data, esperado) => {
    expect(dataRelativa(data, '2026-11-30')).toBe(esperado);
  });

  it('atravessa a virada do mês e do ano', () => {
    expect(dataRelativa('2027-01-01', '2026-12-31')).toBe('amanhã');
  });
});
