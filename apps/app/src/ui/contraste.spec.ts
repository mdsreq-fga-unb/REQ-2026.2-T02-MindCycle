import { describe, expect, it } from '@jest/globals';

import { misturar, razaoDeContraste } from './contraste';
import { cores, coresIntensidade } from './tema';

describe('contraste', () => {
  it('bate com os valores documentados em tema.ts', () => {
    const inkSoft = razaoDeContraste(cores.inkSoft, cores.ground);
    const plum = razaoDeContraste(cores.plum, cores.ground);
    expect(inkSoft).toBeGreaterThanOrEqual(5.17);
    expect(inkSoft).toBeLessThanOrEqual(5.19);
    expect(plum).toBeGreaterThanOrEqual(4.89);
    expect(plum).toBeLessThanOrEqual(4.91);
  });

  it('mistura duas cores arredondando cada canal', () => {
    expect(misturar('#FFFFFF', '#000000', 0.5)).toBe('#808080');
  });

  it.each([1, 2, 3] as const)('mantem contraste AA no rotulo da intensidade %s', (intensidade) => {
    const paleta = coresIntensidade[intensidade];
    expect(razaoDeContraste(paleta.texto, paleta.fundo)).toBeGreaterThanOrEqual(4.5);
  });
});
