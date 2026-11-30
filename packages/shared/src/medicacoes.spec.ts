import { describe, expect, it } from 'vitest';
import { cadastroMedicacaoSchema, NOME_MEDICACAO_MAXIMO } from './medicacoes.js';

describe('Contrato da medicação (HU30)', () => {
  it('identifica a medicação pelo nome, sem espaços nas pontas, e pelo uso', () => {
    expect(cadastroMedicacaoSchema.parse({ nome: '  Losartana  ', uso: 'diario' })).toEqual({
      nome: 'Losartana',
      uso: 'diario',
    });
    expect(cadastroMedicacaoSchema.parse({ nome: 'Dipirona', uso: 'esporadico' }).uso).toBe(
      'esporadico',
    );
  });

  it.each([
    { uso: 'diario' },
    { nome: '   ', uso: 'diario' },
    { nome: 'x'.repeat(NOME_MEDICACAO_MAXIMO + 1), uso: 'diario' },
    { nome: 'Dipirona' },
    { nome: 'Dipirona', uso: 'semanal' },
    { nome: 'Dipirona', uso: null },
  ])('recusa corpo inválido: %j', (dados) => {
    expect(cadastroMedicacaoSchema.safeParse(dados).success).toBe(false);
  });

  it('não aceita campos além do nome e do uso', () => {
    expect(
      cadastroMedicacaoSchema.safeParse({ nome: 'Dipirona', uso: 'diario', usuariaId: 'outra' })
        .success,
    ).toBe(false);
  });
});
