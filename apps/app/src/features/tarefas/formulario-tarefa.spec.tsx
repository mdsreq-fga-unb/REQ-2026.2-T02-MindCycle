import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Tarefa } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { textos } from '@/textos';
import { FormularioTarefa } from './formulario-tarefa';

jest.mock('expo-router', () => ({ router: { canGoBack: () => true, back: jest.fn() } }));
jest.mock('@/api/endpoints', () => ({
  api: { cadastrarTarefa: jest.fn(), editarTarefa: jest.fn(), adiarTarefa: jest.fn() },
}));

const tarefa: Tarefa = {
  id: 'tarefa',
  titulo: 'Ler',
  dataPlanejada: '2026-11-18',
  prazo: '2026-11-20',
  prioridade: 2,
  energia: 2,
  duracaoMinutos: null,
  criadaEm: '2026-11-15T12:00:00Z',
  concluidaEm: null,
};

describe('Escolha da data planejada no cadastro', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  async function abrir(editando = false) {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: Infinity },
      },
    });
    const aoConcluir = jest.fn();
    await render(
      <QueryClientProvider client={client}>
        <FormularioTarefa
          hoje="2026-11-15"
          tarefa={editando ? tarefa : undefined}
          aoConcluir={aoConcluir}
        />
      </QueryClientProvider>,
    );
    if (!editando) {
      await fireEvent.changeText(screen.getByLabelText(textos.tarefas.nova.campoTitulo), 'Ler');
      await fireEvent.changeText(
        screen.getByLabelText(textos.tarefas.nova.campoPrazo),
        '20/11/2026',
      );
      for (const radio of screen.getAllByRole('radio', { name: 'Média' }))
        await fireEvent.press(radio);
    }
    return { aoConcluir };
  }

  it('começa em hoje, mas envia a data escolhida pela usuária', async () => {
    jest.mocked(api.cadastrarTarefa).mockResolvedValue(tarefa);
    const { aoConcluir } = await abrir();
    expect(screen.getByLabelText(textos.tarefas.nova.campoPlanejada).props.value).toBe(
      '15/11/2026',
    );
    await fireEvent.changeText(
      screen.getByLabelText(textos.tarefas.nova.campoPlanejada),
      '18/11/2026',
    );
    await fireEvent.press(screen.getByText(textos.tarefas.nova.botao));
    await waitFor(() => expect(aoConcluir).toHaveBeenCalledWith(tarefa));
    expect(api.cadastrarTarefa).toHaveBeenCalledWith(
      expect.objectContaining({ dataPlanejada: '2026-11-18', prazo: '2026-11-20' }),
    );
  });

  it.each(['', '30/02/2026', '14/11/2026'])(
    'não envia uma data planejada inválida: %s',
    async (data) => {
      await abrir();
      await fireEvent.changeText(
        screen.getByLabelText(textos.tarefas.nova.campoPlanejada),
        data,
      );
      await fireEvent.press(screen.getByText(textos.tarefas.nova.botao));
      expect(api.cadastrarTarefa).not.toHaveBeenCalled();
    },
  );

  it('avisa se o planejamento ultrapassa a data limite', async () => {
    await abrir();
    await fireEvent.changeText(
      screen.getByLabelText(textos.tarefas.nova.campoPlanejada),
      '21/11/2026',
    );
    expect(screen.getByText(textos.tarefas.item.depoisDoLimite)).toBeTruthy();
  });

  it('não envia a data planejada na edição comum, que continua usando o adiamento', async () => {
    jest.mocked(api.editarTarefa).mockResolvedValue(tarefa);
    const { aoConcluir } = await abrir(true);
    expect(screen.queryByLabelText(textos.tarefas.nova.campoPlanejada)).toBeNull();
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.salvar));
    await waitFor(() => expect(aoConcluir).toHaveBeenCalledWith(tarefa));
    expect(api.editarTarefa).toHaveBeenCalledWith(tarefa.id, {
      titulo: 'Ler',
      prazo: tarefa.prazo,
      prioridade: 2,
      energia: 2,
      duracaoMinutos: null,
    });
  });

  it('oferece adiamento na edição e mantém os campos não salvos após confirmar', async () => {
    jest.mocked(api.adiarTarefa).mockResolvedValue({ ...tarefa, dataPlanejada: '2026-11-19' });
    jest
      .mocked(api.editarTarefa)
      .mockResolvedValue({ ...tarefa, titulo: 'Novo rascunho', dataPlanejada: '2026-11-19' });
    await abrir(true);
    await fireEvent.changeText(
      screen.getByLabelText(textos.tarefas.nova.campoTitulo),
      'Novo rascunho',
    );
    await fireEvent.changeText(screen.getByLabelText(textos.tarefas.nova.campoDuracao), '45');
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.abrir));
    expect(screen.queryByText(textos.tarefas.detalhe.salvar)).toBeNull();
    await fireEvent.press(
      screen.getByRole('radio', { name: textos.tarefas.adiamento.motivos.pausa }),
    );
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.salvar));
    await screen.findByText(textos.tarefas.adiamento.confirmado);
    expect(screen.getByText('19/11/2026')).toBeTruthy();
    expect(screen.getByLabelText(textos.tarefas.nova.campoTitulo).props.value).toBe(
      'Novo rascunho',
    );
    expect(screen.getByLabelText(textos.tarefas.nova.campoDuracao).props.value).toBe('45');
    expect(api.editarTarefa).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.salvar));
    await waitFor(() =>
      expect(api.editarTarefa).toHaveBeenCalledWith(tarefa.id, {
        titulo: 'Novo rascunho',
        prazo: tarefa.prazo,
        prioridade: 2,
        energia: 2,
        duracaoMinutos: 45,
      }),
    );
    expect(api.adiarTarefa).toHaveBeenCalledWith(tarefa.id, {
      dataPlanejada: '2026-11-19',
      motivo: 'pausa',
    });
  });

  it('volta ao rascunho da edição ao cancelar o adiamento', async () => {
    await abrir(true);
    await fireEvent.changeText(
      screen.getByLabelText(textos.tarefas.nova.campoTitulo),
      'Rascunho preservado',
    );
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.abrir));
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.cancelar));
    expect(screen.getByLabelText(textos.tarefas.nova.campoTitulo).props.value).toBe(
      'Rascunho preservado',
    );
    expect(api.adiarTarefa).not.toHaveBeenCalled();
  });
});
