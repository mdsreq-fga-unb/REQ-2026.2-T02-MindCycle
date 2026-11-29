import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { Usuaria } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { ErroApi } from '@/api/cliente';
import Conta from '@/app/(app)/(abas)/conta';
import PropostaConsultar from '@/app/(app)/proposta-consultar';
import Proposta from '@/app/proposta';
import { textos } from '@/textos';

jest.mock('@/api/endpoints', () => ({ api: { marcarPropostaVista: jest.fn() } }));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), canGoBack: () => false },
}));
// A seção do PIN tem testes e dados próprios: aqui a aba Conta é só o caminho.
jest.mock('@/features/conta/secao-pin', () => ({ SecaoPin: () => null }));
jest.mock('@/sessao/sessao', () => ({
  useSessao: () => ({ conta: undefined, sair: jest.fn() }),
}));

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

describe('Rever a proposta em Conta (HU27)', () => {
  beforeEach(() => {
    marcar.mockReset();
    jest.mocked(router.push).mockReset();
    jest.mocked(router.replace).mockReset();
  });

  it('a aba Conta leva à proposta', async () => {
    await render(<Conta />);

    await fireEvent.press(screen.getByRole('button', { name: t.consultar }));

    expect(router.push).toHaveBeenCalledWith('/proposta-consultar');
  });

  it('mostra o mesmo texto e volta à conta sem marcar nada de novo', async () => {
    await render(<PropostaConsultar />);

    expect(screen.getByRole('header', { name: t.titulo })).toBeTruthy();
    expect(screen.getByText(t.introducao)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.voltar }));

    expect(router.replace).toHaveBeenCalledWith('/conta');
    expect(marcar).not.toHaveBeenCalled();
  });
});
