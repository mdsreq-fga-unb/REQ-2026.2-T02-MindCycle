import { describe, expect, it } from '@jest/globals';
import { render, screen } from '@testing-library/react-native';

import { Tela } from '../componentes';
import { razaoDeContraste } from '../contraste';
import { cores } from '../tema';

import { CORES_PAPEL } from './fundo-papel';

// Na @testing-library/react-native 14, render é assíncrono.
const fundos = ['mare', 'ceu', 'papel'] as const;

describe('fundos da Tela', () => {
  it.each(fundos)('o fundo %s aparece quando a Tela o pede', async (fundo) => {
    await render(<Tela fundo={fundo} />);

    expect(screen.getByTestId(`fundo-${fundo}`, { includeHiddenElements: true })).toBeTruthy();
  });

  it('sem fundo, nenhum dos três aparece', async () => {
    await render(<Tela />);

    for (const fundo of fundos) {
      expect(screen.queryByTestId(`fundo-${fundo}`, { includeHiddenElements: true })).toBeNull();
    }
  });

  it.each(fundos)('o fundo %s fica escondido do leitor de tela', async (fundo) => {
    await render(<Tela fundo={fundo} />);

    expect(screen.queryByTestId(`fundo-${fundo}`)).toBeNull();
  });
});

// Medido: #FBF1F5 inkSoft 5,18 / plum 4,90; #F6E7EF inkSoft 4,80 / plum 4,54.
describe('contraste do fundo Papel (RNF11)', () => {
  it.each(CORES_PAPEL)('inkSoft e plum passam no AA sobre %s', (cor) => {
    const inkSoft = razaoDeContraste(cores.inkSoft, cor);
    const plum = razaoDeContraste(cores.plum, cor);
    expect(inkSoft).toBeGreaterThanOrEqual(4.5);
    expect(plum).toBeGreaterThanOrEqual(4.5);
  });
});
