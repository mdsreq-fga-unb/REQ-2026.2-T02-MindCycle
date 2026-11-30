import { describe, expect, it } from '@jest/globals';

import { dataDoAparelho, proximoDisparo } from './horario';

const HORA = 20;

// Datas locais (fuso do aparelho), como o app usa.
const em = (dia: number, hora: number, minuto = 0, mes = 10) =>
  new Date(2026, mes, dia, hora, minuto);

describe('proximoDisparo (HU03, HU14)', () => {
  it('antes do horário, dispara hoje', () => {
    expect(proximoDisparo(em(30, 9), HORA)).toEqual(em(30, 20));
  });

  it('no horário ou depois, dispara amanhã', () => {
    expect(proximoDisparo(em(29, 20), HORA)).toEqual(em(30, 20));
    expect(proximoDisparo(em(29, 21, 30), HORA)).toEqual(em(30, 20));
  });

  it('pulando hoje, dispara amanhã mesmo antes do horário', () => {
    expect(proximoDisparo(em(29, 9), HORA, true)).toEqual(em(30, 20));
  });

  it('acerta a virada do mês e do ano', () => {
    expect(proximoDisparo(em(30, 22), HORA)).toEqual(em(1, 20, 0, 11));
    expect(proximoDisparo(em(31, 22, 0, 11), 8)).toEqual(new Date(2027, 0, 1, 8));
  });
});

describe('dataDoAparelho', () => {
  it('usa o calendário local, com zeros à esquerda', () => {
    expect(dataDoAparelho(em(1, 23, 59, 0))).toBe('2026-01-01');
    expect(dataDoAparelho(em(30, 0, 0))).toBe('2026-11-30');
  });
});
