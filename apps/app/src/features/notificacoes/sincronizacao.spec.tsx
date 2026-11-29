import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react-native';

import { api } from '@/api/endpoints';

import { agendadorDoAparelho } from './agendador';
import { useSincronizarNotificacoes } from './consulta';

jest.mock('expo-notifications', () => ({}));
jest.mock('@/api/endpoints', () => ({ api: { preferenciasNotificacao: jest.fn() } }));
jest.mock('./agendador', () => ({
  agendadorDoAparelho: {
    permissao: jest.fn(),
    pedirPermissao: jest.fn(),
    agendar: jest.fn(),
    cancelarTodos: jest.fn(),
  },
}));

const consultar = jest.mocked(api.preferenciasNotificacao);
const cancelarTodos = jest.mocked(agendadorDoAparelho.cancelarTodos);

function Sincroniza() {
  useSincronizarNotificacoes();
  return null;
}

async function sincronizar() {
  const cliente = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={cliente}>
      <Sincroniza />
    </QueryClientProvider>,
  );
}

describe('Sincronização das preferências neste aparelho (HU29)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    cancelarTodos.mockResolvedValue();
  });

  it('desligadas em outro aparelho, cancela os agendamentos daqui', async () => {
    consultar.mockResolvedValue({ ativas: false, detalhesDoCiclo: false, atualizadoEm: 'x' });
    await sincronizar();
    await waitFor(() => expect(cancelarTodos).toHaveBeenCalledTimes(1));
  });

  it('ligadas, não mexe nos agendamentos', async () => {
    consultar.mockResolvedValue({ ativas: true, detalhesDoCiclo: false, atualizadoEm: 'x' });
    await sincronizar();
    await waitFor(() => expect(consultar).toHaveBeenCalled());
    expect(cancelarTodos).not.toHaveBeenCalled();
  });
});
