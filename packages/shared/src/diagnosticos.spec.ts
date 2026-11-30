import { describe, expect, it } from 'vitest';
import {
  NOME_DIAGNOSTICO_MAXIMO,
  normalizarNomeDiagnostico,
  registroDiagnosticoSchema,
} from './diagnosticos.js';

describe('Contrato do diagnóstico (HU34)', () => {
  it('registra pelo nome, sem espaços nas pontas', () => {
    expect(registroDiagnosticoSchema.parse({ nome: '  Enxaqueca ' })).toEqual({ nome: 'Enxaqueca' });
  });

  it.each([
    {},
    { nome: '   ' },
    { nome: 'x'.repeat(NOME_DIAGNOSTICO_MAXIMO + 1) },
    { nome: null },
    { nome: 'Diabetes', usuariaId: 'outra' },
  ])('recusa corpo inválido: %j', (dados) => {
    expect(registroDiagnosticoSchema.safeParse(dados).success).toBe(false);
  });
});

describe('normalizarNomeDiagnostico', () => {
  it('trata como o mesmo diagnóstico com outras maiúsculas, acentos ou espaços', () => {
    const esperado = normalizarNomeDiagnostico('Hipertensão');
    expect(normalizarNomeDiagnostico('hipertensao')).toBe(esperado);
    expect(normalizarNomeDiagnostico('  HIPERTENSÃO ')).toBe(esperado);
    expect(normalizarNomeDiagnostico('Diabetes  tipo 2')).toBe(normalizarNomeDiagnostico('diabetes tipo 2'));
  });

  it('diferencia diagnósticos de nomes diferentes', () => {
    expect(normalizarNomeDiagnostico('Diabetes tipo 1')).not.toBe(
      normalizarNomeDiagnostico('Diabetes tipo 2'),
    );
  });
});
