import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import type { Tarefa } from '@mindcycle/shared';

import TarefaEditar from '@/app/(app)/tarefa';
import { api } from '@/api/endpoints';
import { textos } from '@/textos';
import { useTarefa } from './consulta';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));
jest.mock('./consulta', () => ({ useTarefa: jest.fn(), chaveTarefas: ['tarefas'] }));
jest.mock('@/sessao/sessao', () => ({
  useSessao: () => ({ conta: { hoje: '2026-11-15', fuso: 'America/Sao_Paulo' } }),
}));
jest.mock('@/api/endpoints', () => ({ api: { editarTarefa: jest.fn() } }));

const tarefa: Tarefa = {
  id: 'tarefa',
  titulo: 'Estudar',
  prazo: '2026-11-20',
  dataPlanejada: '2026-11-15',
  prioridade: 2,
  energia: 1,
  duracaoMinutos: null,
  criadaEm: '2026-11-15T12:00:00.000Z',
  concluidaEm: null,
};

describe('Edição de abertas e informações de concluídas', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useLocalSearchParams).mockReturnValue({ id: tarefa.id });
    jest.mocked(router.canGoBack).mockReturnValue(true);
    jest
      .mocked(useTarefa)
      .mockReturnValue({ data: tarefa, isPending: false, isError: false } as ReturnType<
        typeof useTarefa
      >);
  });

  async function abrir() {
    const client = new QueryClient({
      defaultOptions: {
        queries: { gcTime: Infinity, retry: false },
        mutations: { gcTime: Infinity, retry: false },
      },
    });
    await render(
      <QueryClientProvider client={client}>
        <TarefaEditar />
      </QueryClientProvider>,
    );
    return client;
  }

  it('carrega o formulário e cancela sem alterar a tarefa', async () => {
    await abrir();
    expect(screen.getByLabelText(textos.tarefas.nova.campoTitulo).props.value).toBe(
      tarefa.titulo,
    );
    await fireEvent.press(screen.getByText(textos.tarefas.nova.cancelar));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(api.editarTarefa).not.toHaveBeenCalled();
  });

  it('mostra somente informações quando a tarefa está concluída, mesmo sem parâmetro de leitura', async () => {
    jest
      .mocked(useTarefa)
      .mockReturnValue({
        data: { ...tarefa, concluidaEm: '2026-11-15T12:00:00.000Z' },
        isPending: false,
        isError: false,
      } as ReturnType<typeof useTarefa>);
    await abrir();
    expect(screen.getByText(tarefa.titulo)).toBeTruthy();
    expect(screen.getByText(textos.tarefas.concluidaEm('15/11/2026'))).toBeTruthy();
    expect(screen.getByText(textos.tarefas.item.rotuloPlanejamento)).toBeTruthy();
    expect(screen.queryByLabelText(textos.tarefas.nova.campoTitulo)).toBeNull();
    expect(screen.queryByText(textos.tarefas.detalhe.salvar)).toBeNull();
    expect(screen.queryByText(textos.tarefas.adiamento.abrir)).toBeNull();
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.voltar));
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(api.editarTarefa).not.toHaveBeenCalled();
  });

  it('preserva o modo de consulta solicitado pelo cartão mesmo se os dados mudarem', async () => {
    jest
      .mocked(useLocalSearchParams)
      .mockReturnValue({ id: tarefa.id, somenteLeitura: '1' });
    await abrir();
    expect(screen.getByText(tarefa.titulo)).toBeTruthy();
    expect(screen.queryByLabelText(textos.tarefas.nova.campoTitulo)).toBeNull();
  });

  it('salva no cache e volta à lista depois da resposta da API', async () => {
    jest.mocked(api.editarTarefa).mockResolvedValue({ ...tarefa, titulo: 'Revisar' });
    const client = await abrir();
    await fireEvent.changeText(
      screen.getByLabelText(textos.tarefas.nova.campoTitulo),
      'Revisar',
    );
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.salvar));
    await waitFor(() => expect(router.back).toHaveBeenCalledTimes(1));
    expect(api.editarTarefa).toHaveBeenCalledWith(
      tarefa.id,
      expect.objectContaining({ titulo: 'Revisar' }),
    );
    expect(client.getQueryData(['tarefas', 'detalhe', tarefa.id])).toEqual({
      ...tarefa,
      titulo: 'Revisar',
    });
  });

  it('volta à aba quando a edição foi aberta sem histórico de navegação', async () => {
    jest.mocked(router.canGoBack).mockReturnValue(false);
    await abrir();
    await fireEvent.press(screen.getByText(textos.tarefas.nova.cancelar));
    expect(router.replace).toHaveBeenCalledWith('/tarefas');
  });

  it('não abre formulário sem um identificador válido', async () => {
    jest.mocked(useLocalSearchParams).mockReturnValue({});
    await abrir();
    expect(screen.getByText(textos.tarefas.detalhe.idInvalido)).toBeTruthy();
    expect(screen.queryByLabelText(textos.tarefas.nova.campoTitulo)).toBeNull();
  });

  it('mostra carregamento sem permitir editar dados ainda ausentes', async () => {
    jest
      .mocked(useTarefa)
      .mockReturnValue({ isPending: true, isError: false } as ReturnType<
        typeof useTarefa
      >);
    await abrir();
    expect(screen.getByText(textos.tarefas.carregando)).toBeTruthy();
    expect(screen.queryByLabelText(textos.tarefas.nova.campoTitulo)).toBeNull();
  });

  it('não oferece dados antigos para edição quando a consulta falha', async () => {
    jest.mocked(useTarefa).mockReturnValue({
      data: tarefa,
      isPending: false,
      isError: true,
      error: new Error('Sem rede'),
    } as ReturnType<typeof useTarefa>);
    await abrir();
    expect(screen.getByText(textos.erros.generico)).toBeTruthy();
    expect(screen.getByText(textos.conexao.tentarDeNovo)).toBeTruthy();
    expect(screen.queryByLabelText(textos.tarefas.nova.campoTitulo)).toBeNull();
  });
});
