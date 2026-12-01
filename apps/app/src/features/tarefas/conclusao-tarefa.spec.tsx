import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import type { Tarefa } from '@mindcycle/shared';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

import { ListaTarefas } from './lista-tarefas';
import { api } from '@/api/endpoints';
import { textos } from '@/textos';

jest.mock('expo-haptics', () => ({
  NotificationFeedbackType: { Success: 'success' },
  AndroidHaptics: { Confirm: 'confirm' },
  notificationAsync: jest.fn(async () => {}),
  performAndroidHapticsAsync: jest.fn(async () => {}),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/api/endpoints', () => ({
  api: {
    concluirTarefa: jest.fn(),
    reabrirTarefa: jest.fn(),
    adiarTarefa: jest.fn(),
  },
}));

const tarefa: Tarefa = {
  id: 'tarefa',
  titulo: 'Revisar relatorio',
  prazo: '2026-11-20',
  prioridade: 2,
  energia: 1,
  duracaoMinutos: null,
  dataPlanejada: '2026-11-15',
  criadaEm: '2026-11-10T12:00:00.000Z',
  concluidaEm: null,
};
const feita = { ...tarefa, concluidaEm: '2026-11-15T12:00:00.000Z' };

// Observa o mesmo cache da tela: concluir ou reabrir remove o cartão da lista atual.
function ListaComCache({ concluidas }: { concluidas: boolean }) {
  const consulta = useQuery<Tarefa[]>({
    queryKey: ['tarefas', concluidas ? 'concluidas' : 'abertas'],
    queryFn: async () => [],
    enabled: false,
  });
  return (
    <ListaTarefas
      tarefas={consulta.data ?? []}
      hoje="2026-11-15"
      fuso="America/Sao_Paulo"
      concluidas={concluidas}
    />
  );
}

describe('Conclusão e reabertura no cartão (HU20)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  async function abrir(concluidas = false) {
    jest.mocked(api.concluirTarefa).mockResolvedValue(feita);
    jest.mocked(api.reabrirTarefa).mockResolvedValue(tarefa);
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: Infinity },
      },
    });
    client.setQueryData(['tarefas', 'abertas'], concluidas ? [] : [tarefa]);
    client.setQueryData(['tarefas', 'concluidas'], concluidas ? [feita] : []);
    jest
      .spyOn(client, 'invalidateQueries')
      .mockImplementation(() => new Promise<void>(() => {}));
    await render(
      <QueryClientProvider client={client}>
        <ListaComCache concluidas={concluidas} />
      </QueryClientProvider>,
    );
    return client;
  }

  async function confirmar() {
    await fireEvent.press(
      screen.getByLabelText(`${textos.tarefas.detalhe.concluir}: ${tarefa.titulo}`),
    );
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.confirmarConclusao));
  }

  it('pede confirmação antes de enviar e permite cancelar sem concluir', async () => {
    await abrir();
    await fireEvent.press(
      screen.getByLabelText(`${textos.tarefas.detalhe.concluir}: ${tarefa.titulo}`),
    );
    expect(screen.getByText(textos.tarefas.detalhe.avisoConclusao)).toBeTruthy();
    expect(api.concluirTarefa).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.cancelar));
    expect(screen.queryByText(textos.tarefas.detalhe.avisoConclusao)).toBeNull();
    expect(api.concluirTarefa).not.toHaveBeenCalled();
    expect(Haptics.performAndroidHapticsAsync).not.toHaveBeenCalled();
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('oferece adiamento no cartão e permite cancelar sem concluir', async () => {
    await abrir();
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.abrir));
    expect(screen.getByLabelText(textos.tarefas.adiamento.campoData)).toBeTruthy();
    expect(
      screen.queryByLabelText(`${textos.tarefas.detalhe.concluir}: ${tarefa.titulo}`),
    ).toBeNull();
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.cancelar));
    expect(
      screen.getByLabelText(`${textos.tarefas.detalhe.concluir}: ${tarefa.titulo}`),
    ).toBeTruthy();
    expect(api.concluirTarefa).not.toHaveBeenCalled();
    expect(api.adiarTarefa).not.toHaveBeenCalled();
  });

  it('mantém a celebração quando o último cartão sai da lista, sem esperar a reconsulta', async () => {
    const client = await abrir();
    await confirmar();
    expect(await screen.findByText(textos.tarefas.detalhe.concluida)).toBeTruthy();
    expect(screen.getByTestId('feedback-conclusao')).toBeTruthy();
    expect(screen.getByText(textos.tarefas.detalhe.celebracao)).toBeTruthy();
    expect(
      screen.queryByLabelText(`${textos.tarefas.detalhe.editar}: ${tarefa.titulo}`),
    ).toBeNull();
    expect(client.getQueryData(['tarefas', 'concluidas'])).toEqual([feita]);
    expect(api.concluirTarefa).toHaveBeenCalledTimes(1);
    expect(api.concluirTarefa).toHaveBeenCalledWith(tarefa.id);
  });

  it('celebra no Android mesmo sem suporte à vibração', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    jest
      .mocked(Haptics.performAndroidHapticsAsync)
      .mockRejectedValueOnce(new Error('Sem suporte'));
    await abrir();
    await confirmar();
    await screen.findByText(textos.tarefas.detalhe.concluida);
    expect(Haptics.performAndroidHapticsAsync).toHaveBeenCalledWith(
      Haptics.AndroidHaptics.Confirm,
    );
  });

  it('não celebra nem vibra se a conclusão falhar e preserva o cartão', async () => {
    await abrir();
    jest.mocked(api.concluirTarefa).mockRejectedValueOnce(new Error('Sem rede'));
    await confirmar();
    await screen.findByText(textos.erros.generico);
    expect(screen.queryByTestId('feedback-conclusao')).toBeNull();
    expect(screen.getByText(tarefa.titulo)).toBeTruthy();
    expect(Haptics.performAndroidHapticsAsync).not.toHaveBeenCalled();
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
  });

  it('abrir uma tarefa já concluída não dispara uma nova celebração', async () => {
    await abrir(true);
    expect(screen.queryByTestId('feedback-conclusao')).toBeNull();
    expect(Haptics.performAndroidHapticsAsync).not.toHaveBeenCalled();
    expect(Haptics.notificationAsync).not.toHaveBeenCalled();
    expect(
      screen.queryByLabelText(`${textos.tarefas.detalhe.concluir}: ${tarefa.titulo}`),
    ).toBeNull();
    expect(screen.queryByTestId('check-concluida')).toBeNull();
    expect(
      screen.queryByTestId('check-concluida', { includeHiddenElements: true }),
    ).toBeNull();
  });

  it('reabrir remove o cartão das concluídas e preserva o retorno da ação', async () => {
    const client = await abrir(true);
    await fireEvent.press(
      screen.getByLabelText(`${textos.tarefas.detalhe.reabrir}: ${tarefa.titulo}`),
    );
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.confirmarReabertura));
    expect(
      await screen.findByText(`${tarefa.titulo}: ${textos.tarefas.detalhe.reaberta}`),
    ).toBeTruthy();
    expect(
      screen.queryByTestId('check-concluida', { includeHiddenElements: true }),
    ).toBeNull();
    expect(client.getQueryData(['tarefas', 'abertas'])).toEqual([tarefa]);
    expect(api.reabrirTarefa).toHaveBeenCalledTimes(1);
    expect(api.reabrirTarefa).toHaveBeenCalledWith(tarefa.id);
  });
});
