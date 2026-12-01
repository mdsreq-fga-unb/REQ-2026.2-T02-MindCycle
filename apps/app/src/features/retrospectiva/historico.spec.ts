import { describe, expect, it } from '@jest/globals';
import type { RetrospectivaDTO } from '@mindcycle/shared';

import {
  diasPorSintoma,
  diferenca,
  intervalosDoMes,
  mediaDosIntervalos,
  mesesAntes,
  totalDoMes,
  ultimosIntervalos,
} from './historico';

const vazio = (ano: number, mes: number): RetrospectivaDTO => ({
  ano,
  mes,
  ciclo: null,
  checkins: null,
  tarefas: null,
  atividades: null,
});

describe('mesesAntes', () => {
  it('devolve os meses anteriores, do mais antigo ao mais recente', () => {
    expect(mesesAntes({ ano: 2026, mes: 11 }, 3)).toEqual([
      { ano: 2026, mes: 8 },
      { ano: 2026, mes: 9 },
      { ano: 2026, mes: 10 },
    ]);
  });

  it('atravessa a virada do ano', () => {
    expect(mesesAntes({ ano: 2026, mes: 2 }, 2)).toEqual([
      { ano: 2025, mes: 12 },
      { ano: 2026, mes: 1 },
    ]);
  });
});

describe('intervalos entre ciclos (HU23, HU06)', () => {
  const inicios = ['2026-07-01', '2026-07-31', '2026-08-27', '2026-09-27', '2026-10-28', '2026-11-25'];

  it('conta os dias desde o início anterior, mesmo que ele seja de outro mês', () => {
    expect(intervalosDoMes(inicios, { ano: 2026, mes: 11 })).toEqual([
      { inicio: '2026-11-25', anterior: '2026-10-28', dias: 28 },
    ]);
  });

  it('o primeiro início da conta não tem intervalo, e nada é estimado', () => {
    expect(intervalosDoMes(inicios, { ano: 2026, mes: 7 })).toEqual([
      { inicio: '2026-07-01', anterior: null, dias: null },
      { inicio: '2026-07-31', anterior: '2026-07-01', dias: 30 },
    ]);
  });

  it('aceita os inícios fora de ordem, como vêm da API (do mais recente ao mais antigo)', () => {
    expect(intervalosDoMes([...inicios].reverse(), { ano: 2026, mes: 11 })[0]?.dias).toBe(28);
  });

  it('pega os últimos intervalos até o mês, sem os meses seguintes', () => {
    expect(ultimosIntervalos(inicios, { ano: 2026, mes: 10 }, 3).map((i) => i.dias)).toEqual([
      27, 31, 31,
    ]);
  });

  it('a média arredonda e é nula sem nenhum intervalo', () => {
    expect(mediaDosIntervalos(inicios)).toBe(29);
    expect(mediaDosIntervalos(['2026-07-01'])).toBeNull();
  });
});

describe('diferenca', () => {
  it('diz só a direção e o tamanho, sem juízo', () => {
    expect(diferenca(12, 8)).toEqual({ tipo: 'mais', n: 4 });
    expect(diferenca(9, 11)).toEqual({ tipo: 'menos', n: 2 });
    expect(diferenca(5, 5)).toEqual({ tipo: 'igual', n: 0 });
  });
});

describe('totalDoMes', () => {
  it('separa zero de sem registro', () => {
    expect(totalDoMes(vazio(2026, 9), 'tarefas')).toBeNull();
    expect(
      totalDoMes({ ...vazio(2026, 9), tarefas: { concluidas: 3, lista: [] } }, 'tarefas'),
    ).toBe(3);
  });
});

describe('diasPorSintoma', () => {
  it('conta os dias de cada sintoma, do mais frequente ao menos', () => {
    const retro: RetrospectivaDTO = {
      ...vazio(2026, 11),
      checkins: {
        diasComRegistro: 3,
        diasSemSintomas: 1,
        registros: [
          { dataLocal: '2026-11-02', disposicao: 2, semSintomas: false, sintomas: [{ sintoma: 'colica', intensidade: 1 }] },
          { dataLocal: '2026-11-03', disposicao: 1, semSintomas: false, sintomas: [{ sintoma: 'colica', intensidade: 2 }, { sintoma: 'dor_de_cabeca', intensidade: 1 }] },
          { dataLocal: '2026-11-04', disposicao: 3, semSintomas: true, sintomas: [] },
        ],
      },
    };
    expect(diasPorSintoma(retro)).toEqual([
      { sintoma: 'colica', dias: 2 },
      { sintoma: 'dor_de_cabeca', dias: 1 },
    ]);
    expect(diasPorSintoma(vazio(2026, 11))).toEqual([]);
  });
});
