import { describe, expect, it } from 'vitest';
import {
  adiamentoTarefaSchema,
  atualizacaoTarefaSchema,
  cadastroTarefaSchema,
  LIMITE_MOTIVO_ADIAMENTO,
  motivosAdiamento,
} from './tarefas.js';

describe('Contrato do adiamento (HU18)', () => {
  it('aceita apenas uma data de calendário real', () => {
    expect(
      adiamentoTarefaSchema.parse({
        dataPlanejada: '2028-02-29',
        motivo: 'pausa',
      }),
    ).toEqual({
      dataPlanejada: '2028-02-29',
      motivo: 'pausa',
    });
  });
  it.each([
    {},
    { dataPlanejada: '2026-02-30' },
    { dataPlanejada: '15/11/2026' },
    { dataPlanejada: null },
    { dataPlanejada: '2026-11-15T00:00:00Z' },
  ])('recusa corpo inválido: %j', (dados) => {
    expect(
      adiamentoTarefaSchema.safeParse({ motivo: 'pausa', ...dados }).success,
    ).toBe(false);
  });
  it.each(motivosAdiamento)('aceita o motivo %s', (motivo) => {
    expect(
      adiamentoTarefaSchema.safeParse({
        dataPlanejada: '2028-02-29',
        motivo,
        ...(motivo === 'outro'
          ? { descricaoMotivo: 'Surgiu outra atividade' }
          : {}),
      }).success,
    ).toBe(true);
  });
  it('aceita adiar sem motivo: informar é opcional (HU18, critério 2)', () => {
    expect(adiamentoTarefaSchema.parse({ dataPlanejada: '2028-02-29' })).toEqual({
      dataPlanejada: '2028-02-29',
    });
  });
  it.each([null, '', 'invalido', 'nao_detalhar', 1])(
    'recusa motivo inválido: %s',
    (motivo) => {
      expect(
        adiamentoTarefaSchema.safeParse({ dataPlanejada: '2028-02-29', motivo })
          .success,
      ).toBe(false);
    },
  );
  it('recusa texto de motivo sem a opção "outro"', () => {
    expect(
      adiamentoTarefaSchema.safeParse({
        dataPlanejada: '2028-02-29',
        descricaoMotivo: 'texto solto',
      }).success,
    ).toBe(false);
  });
  it('remove espaços das pontas do motivo escrito', () => {
    expect(
      adiamentoTarefaSchema.parse({
        dataPlanejada: '2028-02-29',
        motivo: 'outro',
        descricaoMotivo: '  Outro compromisso  ',
      }).descricaoMotivo,
    ).toBe('Outro compromisso');
  });
  it.each([
    undefined,
    '',
    '   ',
    null,
    'x'.repeat(LIMITE_MOTIVO_ADIAMENTO + 1),
  ])('recusa outro motivo sem texto válido: %j', (descricaoMotivo) => {
    expect(
      adiamentoTarefaSchema.safeParse({
        dataPlanejada: '2028-02-29',
        motivo: 'outro',
        descricaoMotivo,
      }).success,
    ).toBe(false);
  });
  it('recusa texto associado a uma opção pronta para não guardar uma descrição oculta', () => {
    expect(
      adiamentoTarefaSchema.safeParse({
        dataPlanejada: '2028-02-29',
        motivo: 'pausa',
        descricaoMotivo: 'rascunho antigo',
      }).success,
    ).toBe(false);
  });
  it.each(['prazo', 'titulo', 'prioridade', 'origem', 'usuariaId'])(
    'não aceita alterar %s pelo adiamento',
    (campo) => {
      expect(
        adiamentoTarefaSchema.safeParse({
          dataPlanejada: '2026-11-16',
          motivo: 'pausa',
          [campo]: 'outro',
        }).success,
      ).toBe(false);
    },
  );
});

describe('Data planejada no cadastro (HU17)', () => {
  const dados = {
    titulo: 'Ler',
    prazo: '2028-03-02',
    prioridade: 2,
    energia: 1,
  };
  it('não aceita a data planejada vinda do app: ela nasce no hoje da usuária', () => {
    expect(
      cadastroTarefaSchema.parse({ ...dados, dataPlanejada: '2028-02-29' }),
    ).not.toHaveProperty('dataPlanejada');
  });
});

describe('Contrato da edição (HU16)', () => {
  const dados = {
    titulo: '  Ler  ',
    prazo: '2026-01-01',
    prioridade: 2,
    energia: 1,
  };

  it('permite corrigir tarefa com prazo passado e remover a duração', () => {
    expect(
      atualizacaoTarefaSchema.parse({ ...dados, duracaoMinutos: null }),
    ).toEqual({
      ...dados,
      titulo: 'Ler',
      duracaoMinutos: null,
    });
  });

  it.each(['id', 'usuariaId', 'dataPlanejada', 'criadaEm', 'concluidaEm'])(
    'não permite editar o campo interno %s',
    (campo) => {
      expect(
        atualizacaoTarefaSchema.safeParse({ ...dados, [campo]: 'outro' })
          .success,
      ).toBe(false);
    },
  );

  it.each([
    { titulo: '' },
    { prazo: '2026-02-30' },
    { prioridade: 4 },
    { energia: 0 },
    { duracaoMinutos: 1 },
    { duracaoMinutos: 30.5 },
  ])('recusa dados inválidos: %j', (alteracao) => {
    expect(
      atualizacaoTarefaSchema.safeParse({ ...dados, ...alteracao }).success,
    ).toBe(false);
  });
});
