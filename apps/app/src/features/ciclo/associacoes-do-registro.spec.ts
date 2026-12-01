import { describe, expect, it } from '@jest/globals';
import { SINTOMAS, type Sintoma } from '@mindcycle/shared';

import { associacoesDoRegistro } from './associacoes-do-registro';

const registro = (sintomas: Sintoma[]) => ({
  semSintomas: false,
  sintomas: sintomas.map((sintoma) => ({ sintoma, intensidade: 1 as const })),
});

describe('Associações educativas dos sintomas, separadas da estimativa pelas datas', () => {
  it('relaciona cólica, costas e pernas à fase menstrual sem descartar as pernas', () => {
    expect(
      associacoesDoRegistro(registro(['colica', 'dor_nas_costas', 'dor_nas_pernas'])),
    ).toEqual([
      { fase: 'menstrual', sintomas: ['colica', 'dor_nas_costas', 'dor_nas_pernas'] },
    ]);
  });
  it('preserva as duas associações para sensibilidade nos seios', () => {
    expect(associacoesDoRegistro(registro(['sensibilidade_nos_seios']))).toEqual([
      { fase: 'ovulatoria', sintomas: ['sensibilidade_nos_seios'] },
      { fase: 'lutea', sintomas: ['sensibilidade_nos_seios'] },
    ]);
  });
  it.each(SINTOMAS)('o sintoma %s tem associação explícita no catálogo', (sintoma) => {
    const resultado = associacoesDoRegistro(registro([sintoma]));
    expect(resultado.length).toBeGreaterThan(0);
    expect(resultado.every((item) => item.sintomas.includes(sintoma))).toBe(true);
  });
  it('não transforma ausência de sintomas em ovulação ou fase folicular', () => {
    expect(associacoesDoRegistro({ semSintomas: true, sintomas: [] })).toEqual([]);
    expect(associacoesDoRegistro(registro([]))).toEqual([]);
  });
  it('um sintoma compartilhado não apaga uma associação já encontrada', () => {
    expect(associacoesDoRegistro(registro(['colica', 'ansiedade']))).toEqual([
      { fase: 'menstrual', sintomas: ['ansiedade', 'colica'] },
      { fase: 'lutea', sintomas: ['ansiedade'] },
    ]);
  });
  it('ordem, intensidade e repetição não mudam as associações', () => {
    const esperado = associacoesDoRegistro(registro(['colica', 'irritabilidade']));
    expect(
      associacoesDoRegistro({
        semSintomas: false,
        sintomas: [
          { sintoma: 'irritabilidade', intensidade: 3 },
          { sintoma: 'colica', intensidade: 2 },
          { sintoma: 'colica', intensidade: 1 },
        ],
      }),
    ).toEqual(esperado);
  });
});
