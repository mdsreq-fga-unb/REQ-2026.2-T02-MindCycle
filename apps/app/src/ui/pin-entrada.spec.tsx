import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { textos } from '@/textos';

import { PinEntrada } from './pin-entrada';

// Movimento reduzido ligado ou não, conforme o caso.
let mockReduzido = false;
jest.mock('@/ui/movimento', () => ({
  ...jest.requireActual<typeof import('@/ui/movimento')>('@/ui/movimento'),
  useMovimentoReduzido: () => mockReduzido,
}));

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
}));

const petala = (n: number) => screen.getByRole('button', { name: textos.pin.petalas.petala(n) });

describe('PinEntrada: retorno do PIN', () => {
  beforeEach(() => {
    mockReduzido = false;
    jest.mocked(Haptics.selectionAsync).mockClear();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('no erro, os marcadores esvaziam', async () => {
    const { rerender } = await render(<PinEntrada tipo="petalas" aoCompletar={jest.fn()} />);

    await fireEvent.press(petala(1));
    await fireEvent.press(petala(2));
    expect(screen.getByLabelText(textos.pin.progresso(2, 4))).toBeTruthy();

    await rerender(
      <PinEntrada tipo="petalas" aoCompletar={jest.fn()} retorno={{ tipo: 'erro', chave: 1 }} />,
    );
    expect(screen.getByLabelText(textos.pin.progresso(0, 4))).toBeTruthy();
  });

  it('vibra uma vez por toque', async () => {
    await render(<PinEntrada tipo="petalas" aoCompletar={jest.fn()} />);

    await fireEvent.press(petala(1));
    await fireEvent.press(petala(3));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(2);
  });

  it('no acerto, tocar numa pétala não avança o progresso', async () => {
    await render(
      <PinEntrada tipo="petalas" aoCompletar={jest.fn()} retorno={{ tipo: 'acerto', chave: 1 }} />,
    );

    await fireEvent.press(petala(2));
    expect(screen.getByLabelText(textos.pin.progresso(0, 4))).toBeTruthy();
  });

  it('com movimento reduzido, aoTerminarAcerto é chamado na hora', async () => {
    mockReduzido = true;
    jest.useFakeTimers();
    const terminou = jest.fn();
    await render(
      <PinEntrada
        tipo="petalas"
        aoCompletar={jest.fn()}
        retorno={{ tipo: 'acerto', chave: 1 }}
        aoTerminarAcerto={terminou}
      />,
    );

    expect(terminou).toHaveBeenCalledTimes(1);
  });

  it('sem movimento reduzido, aoTerminarAcerto espera a animação da flor', async () => {
    jest.useFakeTimers();
    const terminou = jest.fn();
    await render(
      <PinEntrada
        tipo="petalas"
        aoCompletar={jest.fn()}
        retorno={{ tipo: 'acerto', chave: 1 }}
        aoTerminarAcerto={terminou}
      />,
    );

    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(terminou).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(399);
    });
    expect(terminou).toHaveBeenCalledTimes(1);
  });

  it('o teclado numérico também vibra e esvazia no erro', async () => {
    const { rerender } = await render(<PinEntrada tipo="numerico" aoCompletar={jest.fn()} />);

    await fireEvent.press(screen.getByRole('button', { name: textos.pin.numerico.digito(5) }));
    expect(Haptics.selectionAsync).toHaveBeenCalledTimes(1);
    await rerender(
      <PinEntrada tipo="numerico" aoCompletar={jest.fn()} retorno={{ tipo: 'erro', chave: 1 }} />,
    );
    expect(screen.getByLabelText(textos.pin.progresso(0, 4))).toBeTruthy();
  });
});
