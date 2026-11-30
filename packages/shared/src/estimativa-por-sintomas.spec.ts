import { describe, expect, it } from 'vitest';
import { SINTOMAS } from './checkin.js';
import { FASES } from './fases.js';
import { estimarPorSintomas, estimativaPorSintomasSchema } from './estimativa-por-sintomas.js';

describe('HU08: compatibilidade experimental, nao validacao clinica', () => {
  it('sugere menstrual quando ha correspondencia unica no rascunho', () => {
    expect(estimarPorSintomas(['colica'])).toEqual({
      experimental: true,
      modelo: 'hu08-compatibilidade-v2',
      sugerida: true,
      fase: 'menstrual',
    });
  });
  it('sugere lutea para irritabilidade no rascunho', () => {
    expect(estimarPorSintomas(['irritabilidade'])).toMatchObject({ sugerida: true, fase: 'lutea' });
  });
  it('usa todos os sintomas, sem pesos ou desempate arbitrario', () => {
    expect(estimarPorSintomas(['colica', 'cansaco'])).toMatchObject({
      sugerida: true,
      fase: 'menstrual',
    });
    expect(estimarPorSintomas(['cansaco', 'irritabilidade'])).toMatchObject({
      sugerida: true,
      fase: 'lutea',
    });
  });
  it('nao atribui nenhuma fase por ausencia de sintomas', () => {
    expect(estimarPorSintomas([])).toMatchObject({ sugerida: false, motivo: 'sem_sintomas' });
  });
  it.each([['cansaco'], ['inchaco'], ['sensibilidade_nos_seios']] as const)(
    'um sintoma compartilhado (%s) e ambiguo',
    (sintoma) => {
      expect(estimarPorSintomas([sintoma])).toMatchObject({ sugerida: false, motivo: 'ambiguos' });
    },
  );
  it('nao transforma uma combinacao compartilhada em ovulacao', () => {
    expect(estimarPorSintomas(['inchaco', 'sensibilidade_nos_seios'])).toMatchObject({
      sugerida: false,
      motivo: 'ambiguos',
    });
  });
  it('nao escolhe a primeira fase quando os sintomas se contradizem', () => {
    expect(estimarPorSintomas(['colica', 'irritabilidade'])).toMatchObject({
      sugerida: false,
      motivo: 'contraditorios',
    });
  });
  it('um sintoma sem associacao nao e ignorado para fabricar um resultado', () => {
    expect(estimarPorSintomas(['colica', 'ansiedade'])).toMatchObject({
      sugerida: false,
      motivo: 'sem_associacao',
      fasesCompativeis: [...FASES],
    });
  });
  it.each(SINTOMAS)(
    'todo sintoma do registro (%s) recebe possibilidades sem forcar fase unica',
    (sintoma) => {
      const resultado = estimarPorSintomas([sintoma]);
      const fases = resultado.sugerida ? [resultado.fase] : resultado.fasesCompativeis;
      expect(fases.length).toBeGreaterThan(0);
      expect(fases.every((fase) => FASES.includes(fase))).toBe(true);
      expect(new Set(fases).size).toBe(fases.length);
    },
  );
  it('explicita as fases compartilhadas ou relacionadas a sinais mistos', () => {
    expect(estimarPorSintomas(['cansaco'])).toMatchObject({
      fasesCompativeis: ['menstrual', 'lutea'],
    });
    expect(estimarPorSintomas(['inchaco'])).toMatchObject({
      fasesCompativeis: ['ovulatoria', 'lutea'],
    });
    expect(estimarPorSintomas(['colica', 'irritabilidade'])).toMatchObject({
      fasesCompativeis: ['menstrual', 'lutea'],
    });
    expect(estimarPorSintomas([])).toMatchObject({ fasesCompativeis: [] });
  });
  it('a ordem de selecao nao muda o resultado nem altera a entrada', () => {
    const sintomas = ['colica', 'cansaco'] as const;
    expect(estimarPorSintomas(sintomas)).toEqual(estimarPorSintomas([...sintomas].reverse()));
    expect(sintomas).toEqual(['colica', 'cansaco']);
  });
});

describe('Contrato da HU08', () => {
  it('aceita sintomas conhecidos e lista vazia', () => {
    expect(estimativaPorSintomasSchema.parse({ sintomas: [...SINTOMAS] }).sintomas).toEqual(
      SINTOMAS,
    );
    expect(estimativaPorSintomasSchema.parse({ sintomas: [] })).toEqual({ sintomas: [] });
  });
  it.each([
    {},
    { sintomas: null },
    { sintomas: 'colica' },
    { sintomas: ['inexistente'] },
    { sintomas: ['colica', 'colica'] },
    { sintomas: [], usuariaId: 'outra' },
    { sintomas: [], fase: 'ovulatoria' },
    { sintomas: [], disposicao: 3 },
    { sintomas: [], data: '2026-11-30' },
    { sintomas: Array(SINTOMAS.length + 1).fill('colica') },
  ])('recusa corpo invalido ou campo extra: %j', (corpo) => {
    expect(estimativaPorSintomasSchema.safeParse(corpo).success).toBe(false);
  });
});
