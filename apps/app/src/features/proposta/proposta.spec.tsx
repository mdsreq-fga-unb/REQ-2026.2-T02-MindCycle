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

jest.mock('@/api/endpoints', () => ({
  api: { marcarPropostaVista: jest.fn(), atividadesDeHoje: jest.fn() },
}));
// A miniatura da prática renderiza ListaSugestoes, que usa react-query: os hooks
// de HU24 são mockados para a tela renderizar sem QueryClient.
jest.mock('@/features/acolhimento/consulta', () => ({
  useAtividadesDoDia: jest.fn(() => ({ data: [] })),
  useRegistrarAtividade: jest.fn(() => ({ mutate: jest.fn(), isPending: false, isError: false })),
  useRemoverAtividade: jest.fn(() => ({ mutate: jest.fn(), isPending: false, isError: false })),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: jest.fn(), canGoBack: () => false },
}));
// As seções do PIN e das notificações têm testes e dados próprios: aqui a aba
// Conta é só o caminho.
jest.mock('@/features/conta/secao-pin', () => ({ SecaoPin: () => null }));
// A Conta pinta a onda do fundo com a fase de hoje e liga o puxar para atualizar.
jest.mock('@/features/ciclo/cor-da-fase', () => ({ useCorDaFaseHoje: () => '#EC6F9C' }));
jest.mock('@/ui/atualizar-tela', () => ({ useAtualizarTela: () => async () => {} }));
jest.mock('@/features/notificacoes/secao-notificacoes', () => ({
  SecaoNotificacoes: () => null,
}));
// A cor da onda do fundo vem da consulta do ciclo, que este teste não monta.
jest.mock('@/features/ciclo/cor-da-fase', () => ({ useCorDaFaseHoje: () => '#EC6F9C' }));
// O puxar para atualizar refaz as consultas pelo QueryClient, que este teste não monta.
jest.mock('@/ui/atualizar-tela', () => ({ useAtualizarTela: () => async () => {} }));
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

// Sem coleta por tempo: os caches de consulta e mutação não deixam timers abertos.
function novoCliente() {
  const cliente = new QueryClient({
    defaultOptions: {
      queries: { gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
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

  it('mostra o objetivo do sistema e todos os pontos, recolhidos', async () => {
    await abrir();

    expect(screen.getByRole('header', { name: t.titulo })).toBeTruthy();
    expect(screen.getByText(t.introducao)).toBeTruthy();
    expect(t.itens.map((item) => item.id)).toEqual([
      'hoje',
      'ciclo',
      'tarefas',
      'acolhimento',
      'conta',
    ]);
    for (const item of t.itens) {
      const ponto = screen.getByRole('button', { name: t.rotuloPonto(item) });
      expect(ponto.props.accessibilityState).toMatchObject({ expanded: false });
      // O título e o resumo estão à vista e são lidos pelo botão, uma vez só.
      expect(screen.getByText(item.titulo, { includeHiddenElements: true })).toBeTruthy();
      expect(screen.queryByText(item.titulo)).toBeNull();
      expect(screen.queryByText(item.passos[0])).toBeNull();
    }
  });

  it('cada ponto abre e fecha os passos da tela correspondente', async () => {
    await abrir();

    for (const item of t.itens) {
      const nome = t.rotuloPonto(item);
      await fireEvent.press(screen.getByRole('button', { name: nome }));

      expect(screen.getByRole('button', { name: nome }).props.accessibilityState).toMatchObject({
        expanded: true,
      });
      for (const passo of item.passos) {
        expect(screen.getByText(passo)).toBeTruthy();
      }

      await fireEvent.press(screen.getByRole('button', { name: nome }));

      expect(screen.getByRole('button', { name: nome }).props.accessibilityState).toMatchObject({
        expanded: false,
      });
      expect(screen.queryByText(item.passos[0])).toBeNull();
    }
    // Abrir e fechar os pontos não conta como ter visto a apresentação.
    expect(marcar).not.toHaveBeenCalled();
  });

  it('a prévia de cada tela é decorativa para o leitor de tela', async () => {
    await abrir();

    for (const item of t.itens) {
      // A miniatura existe na tela, mas fica fora da árvore de acessibilidade:
      // quem usa leitor de tela recebe a mesma informação pelo texto.
      expect(screen.getByTestId(`miniatura-${item.id}`, { includeHiddenElements: true })).toBeTruthy();
      expect(screen.queryByTestId(`miniatura-${item.id}`)).toBeNull();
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

  it('mostra os mesmos pontos, abre os detalhes e volta à conta sem marcar nada de novo', async () => {
    await render(<PropostaConsultar />);

    expect(screen.getByRole('header', { name: t.titulo })).toBeTruthy();
    expect(screen.getByText(t.introducao)).toBeTruthy();
    for (const item of t.itens) {
      expect(screen.getByRole('button', { name: t.rotuloPonto(item) })).toBeTruthy();
    }
    const [primeiro] = t.itens;
    await fireEvent.press(
      screen.getByRole('button', { name: t.rotuloPonto(primeiro) }),
    );
    expect(screen.getByText(primeiro.passos[0])).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.comecar })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: t.voltar }));

    expect(router.replace).toHaveBeenCalledWith('/conta');
    expect(marcar).not.toHaveBeenCalled();
  });
});
