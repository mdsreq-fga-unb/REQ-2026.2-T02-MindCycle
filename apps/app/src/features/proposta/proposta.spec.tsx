import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { Usuaria } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { ErroApi } from '@/api/cliente';
import Proposta from '@/app/proposta';
import { textos } from '@/textos';

jest.mock('@/api/endpoints', () => ({ api: { marcarPropostaVista: jest.fn() } }));

const t = textos.proposta;
const marcar = jest.mocked(api.marcarPropostaVista);
const contaNova: Usuaria = {
  id: 'u1',
  email: 'ana@exemplo.com',
  fuso: 'America/Sao_Paulo',
  hoje: '2026-11-28',
  termosAceitos: false,
  tipoPin: null,
  propostaVista: false,
};

// Sem coleta por tempo: o cache da mutação não deixa um timer aberto.
function novoCliente() {
  const cliente = new QueryClient({ defaultOptions: { mutations: { gcTime: Infinity } } });
  cliente.setQueryData(['conta'], contaNova);
  return cliente;
}

async function abrir(cliente = novoCliente()) {
  await render(
    <QueryClientProvider client={cliente}>
      <Proposta />
    </QueryClientProvider>,
  );
  return cliente;
}

describe('Proposta do sistema no primeiro uso (HU27)', () => {
  beforeEach(() => {
    marcar.mockReset();
  });

  it('mostra o objetivo do sistema e como ele ajuda', async () => {
    await abrir();

    expect(screen.getByRole('header', { name: t.titulo })).toBeTruthy();
    expect(screen.getByText(t.introducao)).toBeTruthy();
    for (const item of t.itens) {
      expect(screen.getByText(item.titulo)).toBeTruthy();
      expect(screen.getByText(item.texto)).toBeTruthy();
    }
  });

  it('ao começar, marca a proposta como vista e segue para os termos', async () => {
    marcar.mockResolvedValue(undefined);
    const cliente = await abrir();

    await fireEvent.press(screen.getByRole('button', { name: t.comecar }));

    expect(marcar).toHaveBeenCalledTimes(1);
    // A navegação segue a conta: com propostaVista, a próxima etapa são os termos.
    expect(cliente.getQueryData<Usuaria>(['conta'])?.propostaVista).toBe(true);
  });

  it('sem conexão, avisa e deixa tentar de novo', async () => {
    marcar.mockRejectedValue(new ErroApi(503));
    const cliente = await abrir();

    await fireEvent.press(screen.getByRole('button', { name: t.comecar }));

    expect(await screen.findByText(textos.erros.generico)).toBeTruthy();
    expect(cliente.getQueryData<Usuaria>(['conta'])?.propostaVista).toBe(false);
    expect(screen.getByRole('button', { name: t.comecar })).toBeTruthy();
  });
});
