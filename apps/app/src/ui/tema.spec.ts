import { describe, expect, it } from '@jest/globals';

import { razaoDeContraste } from './contraste';
import { cores, papeis, tipos } from './tema';

// RNF11: todo par de texto e fundo dos papéis passa no AA (4,5:1).
const AA = 4.5;

describe('papéis de cor (RNF11)', () => {
  it.each([
    ['texto sobre superfície', papeis.texto, papeis.superficie],
    ['texto suave sobre superfície', papeis.textoSuave, papeis.superficie],
    ['texto suave sobre superfície suave', papeis.textoSuave, papeis.superficieSuave],
    ['acento de texto sobre o fundo', papeis.acentoTexto, cores.ground],
    ['perigo sobre superfície', papeis.perigo, papeis.superficie],
    ['perigo sobre o fundo', papeis.perigo, cores.ground],
  ])('%s passa no AA', (_nome, texto, fundo) => {
    expect(razaoDeContraste(texto, fundo)).toBeGreaterThanOrEqual(AA);
  });
});

describe('escala de tipos', () => {
  it('títulos de tela e de seção usam a fonte da marca, e a seção é menor', () => {
    expect(tipos.titulo.fontFamily).toBe('Fraunces-SemiBold');
    expect(tipos.secao.fontFamily).toBe('Fraunces-SemiBold');
    expect(tipos.secao.fontSize).toBeLessThan(tipos.titulo.fontSize);
  });

  it('o texto de corpo não fica abaixo de 16', () => {
    expect(tipos.corpo.fontSize).toBeGreaterThanOrEqual(16);
  });
});
