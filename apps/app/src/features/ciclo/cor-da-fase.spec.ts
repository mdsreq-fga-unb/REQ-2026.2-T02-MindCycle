import { describe, expect, it } from '@jest/globals';

import { cores, coresFase } from '@/ui/tema';

import { corDaFase } from './cor-da-fase';

describe('corDaFase', () => {
  it('usa rose sem situação', () => {
    expect(corDaFase(undefined)).toBe(cores.rose);
  });

  it('usa rose quando a fase não foi estimada', () => {
    expect(corDaFase({ estimada: false, motivo: 'sem_inicio', diaDoCiclo: null })).toBe(cores.rose);
  });

  it('usa a cor da fase estimada de hoje', () => {
    expect(corDaFase({ estimada: true, fase: 'folicular', diaDoCiclo: 6, duracao: 28 })).toBe(
      coresFase.folicular,
    );
    expect(corDaFase({ estimada: true, fase: 'lutea', diaDoCiclo: 24, duracao: 28 })).toBe(
      coresFase.lutea,
    );
  });
});
