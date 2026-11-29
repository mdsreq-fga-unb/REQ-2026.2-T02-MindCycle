import { describe, expect, it } from 'vitest';
import type { SintomaRegistrado } from './checkin.js';
import {
  DIAS_PADRAO_RELATORIO,
  diasRelatorioSchema,
  montarRelatorioSintomas,
  periodoDoRelatorio,
  type RegistroParaRelatorio,
} from './relatorio-sintomas.js';

const registro = (
  dataLocal: string,
  sintomas: SintomaRegistrado[] = [],
): RegistroParaRelatorio => ({
  dataLocal,
  semSintomas: sintomas.length === 0,
  sintomas,
});

const periodo = { de: '2026-11-01', ate: '2026-11-30' };

describe('periodoDoRelatorio (HU35)', () => {
  it('termina hoje e conta hoje entre os dias', () => {
    expect(periodoDoRelatorio('2026-11-30', 30)).toEqual({
      de: '2026-11-01',
      ate: '2026-11-30',
    });
  });

  it('um dia só é o próprio dia', () => {
    expect(periodoDoRelatorio('2026-11-30', 1)).toEqual({
      de: '2026-11-30',
      ate: '2026-11-30',
    });
  });
});

describe('diasRelatorioSchema (HU35)', () => {
  it('sem valor, usa o padrão', () => {
    expect(diasRelatorioSchema.parse(undefined)).toBe(DIAS_PADRAO_RELATORIO);
  });

  it('lê o número da query string', () => {
    expect(diasRelatorioSchema.parse('30')).toBe(30);
  });

  it.each(['0', '366', '1.5', 'abc'])('recusa %s', (valor) => {
    expect(diasRelatorioSchema.safeParse(valor).success).toBe(false);
  });
});

describe('montarRelatorioSintomas (HU35)', () => {
  it('sem registros, devolve o período e nenhum sintoma', () => {
    expect(montarRelatorioSintomas([], periodo)).toEqual({
      ...periodo,
      diasComRegistro: 0,
      diasSemSintomas: 0,
      sintomas: [],
    });
  });

  // Critério de aceite: cada sintoma registrado no período aparece com a
  // frequência (em dias) e quantos desses dias foram leves, moderados ou intensos.
  it('lista cada sintoma com a frequência em dias e a intensidade', () => {
    const relatorio = montarRelatorioSintomas(
      [
        registro('2026-11-03', [{ sintoma: 'colica', intensidade: 3 }]),
        registro('2026-11-04', [
          { sintoma: 'colica', intensidade: 2 },
          { sintoma: 'cansaco', intensidade: 1 },
        ]),
        registro('2026-11-05', [{ sintoma: 'colica', intensidade: 2 }]),
      ],
      periodo,
    );

    expect(relatorio.diasComRegistro).toBe(3);
    expect(relatorio.diasSemSintomas).toBe(0);
    expect(relatorio.sintomas).toEqual([
      {
        sintoma: 'colica',
        dias: 3,
        porIntensidade: { 1: 0, 2: 2, 3: 1 },
        primeiroDia: '2026-11-03',
        ultimoDia: '2026-11-05',
      },
      {
        sintoma: 'cansaco',
        dias: 1,
        porIntensidade: { 1: 1, 2: 0, 3: 0 },
        primeiroDia: '2026-11-04',
        ultimoDia: '2026-11-04',
      },
    ]);
  });

  // Vários registros no mesmo dia contam um dia só, com a maior intensidade dele.
  it('conta o dia uma vez, com a maior intensidade registrada nele', () => {
    const relatorio = montarRelatorioSintomas(
      [
        registro('2026-11-10', [{ sintoma: 'dor_de_cabeca', intensidade: 1 }]),
        registro('2026-11-10', [{ sintoma: 'dor_de_cabeca', intensidade: 3 }]),
        registro('2026-11-10', [{ sintoma: 'dor_de_cabeca', intensidade: 2 }]),
      ],
      periodo,
    );

    expect(relatorio.diasComRegistro).toBe(1);
    expect(relatorio.sintomas).toEqual([
      expect.objectContaining({
        sintoma: 'dor_de_cabeca',
        dias: 1,
        porIntensidade: { 1: 0, 2: 0, 3: 1 },
      }),
    ]);
  });

  it('conta os dias em que todos os registros foram "sem sintomas"', () => {
    const relatorio = montarRelatorioSintomas(
      [
        registro('2026-11-01'),
        registro('2026-11-02'),
        registro('2026-11-02', [{ sintoma: 'acne', intensidade: 1 }]),
      ],
      periodo,
    );

    expect(relatorio.diasComRegistro).toBe(2);
    expect(relatorio.diasSemSintomas).toBe(1);
  });

  it('deixa de fora os registros fora do período', () => {
    const relatorio = montarRelatorioSintomas(
      [
        registro('2026-10-31', [{ sintoma: 'colica', intensidade: 3 }]),
        registro('2026-11-30', [{ sintoma: 'inchaco', intensidade: 1 }]),
        registro('2026-12-01', [{ sintoma: 'colica', intensidade: 3 }]),
      ],
      periodo,
    );

    expect(relatorio.diasComRegistro).toBe(1);
    expect(relatorio.sintomas.map((s) => s.sintoma)).toEqual(['inchaco']);
  });

  it('ordena do mais frequente ao menos, e empates na ordem da lista', () => {
    const relatorio = montarRelatorioSintomas(
      [
        registro('2026-11-01', [
          { sintoma: 'ansiedade', intensidade: 1 },
          { sintoma: 'cansaco', intensidade: 1 },
          { sintoma: 'colica', intensidade: 1 },
        ]),
        registro('2026-11-02', [{ sintoma: 'ansiedade', intensidade: 1 }]),
      ],
      periodo,
    );

    expect(relatorio.sintomas.map((s) => s.sintoma)).toEqual([
      'ansiedade',
      'colica',
      'cansaco',
    ]);
  });
});
