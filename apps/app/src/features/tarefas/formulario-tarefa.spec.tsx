import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Tarefa } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { textos } from '@/textos';
import { FormularioTarefa } from './formulario-tarefa';

jest.mock('expo-router', () => ({ router: { canGoBack: () => true, back: jest.fn() } }));
jest.mock('@/api/endpoints', () => ({
  api: { cadastrarTarefa: jest.fn(), editarTarefa: jest.fn() },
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
});
