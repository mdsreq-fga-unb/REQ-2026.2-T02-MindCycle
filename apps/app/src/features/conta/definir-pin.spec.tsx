import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { CodigoErro } from '@mindcycle/shared';

import { ErroApi } from '@/api/cliente';
import { api } from '@/api/endpoints';
import DefinirPin from '@/app/(app)/pin-definir';
import { textos } from '@/textos';

jest.mock('@/api/endpoints', () => ({
  api: { conferirSenha: jest.fn(), definirPin: jest.fn() },
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));
jest.mock('@/sessao/sessao', () => ({
  useSessao: () => ({ conta: { tipoPin: null }, destravar: jest.fn() }),
}));

const t = textos.pin.definir;
const conferir = jest.mocked(api.conferirSenha);

async function chegarNaSenha() {
  await render(
    <QueryClientProvider
      client={
        new QueryClient({
          // Sem timers de coleta de cache depois que o formulário é desmontado.
          defaultOptions: {
            queries: { gcTime: Infinity },
            mutations: { gcTime: Infinity },
          },
        })
      }
    >
      <DefinirPin />
    </QueryClientProvider>,
  );
  const numerico = textos.pin.tipos.numerico;
  await fireEvent.press(
    screen.getByRole('radio', { name: `${numerico.nome}. ${numerico.descricao}` }),
  );
  await fireEvent.press(screen.getByRole('button', { name: t.continuar }));
  await fireEvent.changeText(screen.getByLabelText(t.senha), 'uma-senha');
  await fireEvent.press(screen.getByRole('button', { name: t.continuar }));
}

describe('Definir PIN: a senha é conferida na etapa da senha (HU11)', () => {
  beforeEach(() => {
    conferir.mockReset();
  });

  it('senha errada não avança e mostra o aviso', async () => {
    conferir.mockRejectedValue(
      new ErroApi(401, CodigoErro.CredenciaisInvalidas),
    );
    await chegarNaSenha();

    expect(await screen.findByText(textos.pin.senhaIncorreta)).toBeTruthy();
    expect(conferir.mock.calls[0]?.[0]).toBe('uma-senha');
    expect(screen.queryByText(t.escolher)).toBeNull();
    expect(screen.getByLabelText(t.senha)).toBeTruthy();
  });

  it('senha certa segue para a escolha do PIN', async () => {
    conferir.mockResolvedValue(undefined);
    await chegarNaSenha();

    await waitFor(() => expect(screen.getByText(t.escolher)).toBeTruthy());
    expect(conferir.mock.calls[0]?.[0]).toBe('uma-senha');
    expect(api.definirPin).not.toHaveBeenCalled();
  });
});
