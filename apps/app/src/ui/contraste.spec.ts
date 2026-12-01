import { describe, expect, it } from '@jest/globals';

import { misturar, razaoDeContraste } from './contraste';
import { cores, coresFase, coresFaseSuave, coresIntensidade } from './tema';

const FASES = ['menstrual', 'folicular', 'ovulatoria', 'lutea'] as const;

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

  // Calendário do ciclo (HU10): o número do dia vai em ink nos dois fundos; a
  // inicial da fase vai em inkSoft no fundo claro e em ink na cor cheia de hoje.
  it.each(FASES)('mantem contraste AA nos textos do dia na fase %s', (fase) => {
    expect(razaoDeContraste(cores.ink, coresFase[fase])).toBeGreaterThanOrEqual(4.5);
    expect(razaoDeContraste(cores.ink, coresFaseSuave[fase])).toBeGreaterThanOrEqual(4.5);
    expect(razaoDeContraste(cores.inkSoft, coresFaseSuave[fase])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(FASES)('inkSoft nao serve sobre a cor cheia da fase %s', (fase) => {
    expect(razaoDeContraste(cores.inkSoft, coresFase[fase])).toBeLessThan(4.5);
  });
});
