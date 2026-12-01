import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  fireEvent,
  render as renderBase,
  screen,
  waitFor,
} from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { router } from 'expo-router';
import type { Tarefa } from '@mindcycle/shared';
import { StyleSheet } from 'react-native';

import { textos } from '@/textos';
import { api } from '@/api/endpoints';
import { ListaTarefas } from './lista-tarefas';
import { papeis } from '@/ui/tema';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/api/endpoints', () => ({
  api: {
    concluirTarefa: jest.fn(),
    excluirTarefa: jest.fn(),
    reabrirTarefa: jest.fn(),
    editarTarefa: jest.fn(),
  },
}));
jest.mock('expo-haptics', () => ({
  AndroidHaptics: { Confirm: 'confirm' },
  NotificationFeedbackType: { Success: 'success' },
  performAndroidHapticsAsync: jest.fn(async () => {}),
  notificationAsync: jest.fn(async () => {}),
}));

const feita: Tarefa = {
  id: 'tarefa',
  titulo: 'Revisar relatorio',
  prazo: '2026-11-20',
  prioridade: 2,
  energia: 1,
  duracaoMinutos: null,
  dataPlanejada: '2026-11-14',
  criadaEm: '2026-11-10T12:00:00.000Z',
  concluidaEm: '2026-11-15T02:30:00.000Z',
};

function render(elemento: ReactElement) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  return renderBase(
    <QueryClientProvider client={client}>{elemento}</QueryClientProvider>,
  );
}

describe('Reabrir e excluir pelo cartão', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  async function abrir(tarefa: Tarefa) {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: Infinity },
      },
    });
    client.setQueryData(['tarefas', 'abertas'], tarefa.concluidaEm ? [] : [tarefa]);
    client.setQueryData(['tarefas', 'concluidas'], tarefa.concluidaEm ? [tarefa] : []);
    await renderBase(
      <QueryClientProvider client={client}>
        <ListaTarefas
          tarefas={[tarefa]}
          hoje="2026-11-14"
          fuso="America/Sao_Paulo"
          concluidas={!!tarefa.concluidaEm}
        />
      </QueryClientProvider>,
    );
    return client;
  }

  it('reabre a concluída no cartão e atualiza as duas listas sem navegar', async () => {
    const reaberta = { ...feita, concluidaEm: null };
    jest.mocked(api.reabrirTarefa).mockResolvedValue(reaberta);
    const client = await abrir(feita);
    await fireEvent.press(
      screen.getByLabelText(`${textos.tarefas.detalhe.reabrir}: ${feita.titulo}`),
    );
    expect(screen.getByText(textos.tarefas.detalhe.avisoReabertura)).toBeTruthy();
    expect(api.reabrirTarefa).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.confirmarReabertura));
    expect(
      await screen.findByText(`${feita.titulo}: ${textos.tarefas.detalhe.reaberta}`),
    ).toBeTruthy();
    expect(client.getQueryData(['tarefas', 'abertas'])).toEqual([reaberta]);
    expect(client.getQueryData(['tarefas', 'concluidas'])).toEqual([]);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('mantém a tarefa concluída quando reabrir falha', async () => {
    jest.mocked(api.reabrirTarefa).mockRejectedValue(new Error('Sem rede'));
    const client = await abrir(feita);
    await fireEvent.press(
      screen.getByLabelText(`${textos.tarefas.detalhe.reabrir}: ${feita.titulo}`),
    );
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.confirmarReabertura));
    expect(await screen.findByText(textos.erros.generico)).toBeTruthy();
    expect(client.getQueryData(['tarefas', 'concluidas'])).toEqual([feita]);
  });

  it('cancela a reabertura sem enviar e mantém a tarefa nas concluídas', async () => {
    const client = await abrir(feita);
    await fireEvent.press(
      screen.getByLabelText(`${textos.tarefas.detalhe.reabrir}: ${feita.titulo}`),
    );
    expect(screen.getByText(textos.tarefas.detalhe.avisoReabertura)).toBeTruthy();
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.cancelar));
    expect(api.reabrirTarefa).not.toHaveBeenCalled();
    expect(screen.queryByText(textos.tarefas.detalhe.avisoReabertura)).toBeNull();
    expect(client.getQueryData(['tarefas', 'concluidas'])).toEqual([feita]);
    expect(
      screen.getByLabelText(`${textos.tarefas.detalhe.reabrir}: ${feita.titulo}`),
    ).toBeTruthy();
  });

  it.each([null, feita.concluidaEm])(
    'pede confirmação e permite excluir com concluidaEm=%s',
    async (concluidaEm) => {
      const tarefa = { ...feita, concluidaEm };
      jest.mocked(api.excluirTarefa).mockResolvedValue(undefined);
      const client = await abrir(tarefa);
      await fireEvent.press(
        screen.getByLabelText(`${textos.tarefas.detalhe.excluir}: ${feita.titulo}`),
      );
      expect(screen.getByText(textos.tarefas.detalhe.avisoExclusao)).toBeTruthy();
      expect(api.excluirTarefa).not.toHaveBeenCalled();
      await fireEvent.press(screen.getByText(textos.tarefas.detalhe.confirmarExclusao));
      expect(
        await screen.findByText(`${feita.titulo}: ${textos.tarefas.detalhe.excluida}`),
      ).toBeTruthy();
      expect(client.getQueryData(['tarefas', 'abertas'])).toEqual([]);
      expect(client.getQueryData(['tarefas', 'concluidas'])).toEqual([]);
      expect(api.excluirTarefa).toHaveBeenCalledWith(feita.id);
    },
  );

  it('cancela a exclusão sem chamar a API', async () => {
    await abrir(feita);
    await fireEvent.press(
      screen.getByLabelText(`${textos.tarefas.detalhe.excluir}: ${feita.titulo}`),
    );
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.cancelar));
    expect(api.excluirTarefa).not.toHaveBeenCalled();
    expect(screen.queryByText(textos.tarefas.detalhe.avisoExclusao)).toBeNull();
    expect(
      screen.getByLabelText(`${textos.tarefas.detalhe.reabrir}: ${feita.titulo}`),
    ).toBeTruthy();
  });

  it('não apaga do cache quando a exclusão falha', async () => {
    jest.mocked(api.excluirTarefa).mockRejectedValue(new Error('Sem rede'));
    const client = await abrir(feita);
    await fireEvent.press(
      screen.getByLabelText(`${textos.tarefas.detalhe.excluir}: ${feita.titulo}`),
    );
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.confirmarExclusao));
    expect(await screen.findByText(textos.erros.generico)).toBeTruthy();
    expect(client.getQueryData(['tarefas', 'concluidas'])).toEqual([feita]);
  });
});

describe('Lista de tarefas concluidas (HU20)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('mostra a data da conclusao no fuso da usuaria, nao o dia UTC', async () => {
    await render(
      <ListaTarefas
        tarefas={[feita]}
        hoje="2026-11-14"
        fuso="America/Sao_Paulo"
        concluidas
      />,
    );
    expect(screen.getByText(feita.titulo)).toBeTruthy();
    expect(
      StyleSheet.flatten(screen.getByText(feita.titulo).props.style).textDecorationLine,
    ).not.toBe('line-through');
    expect(screen.getByText(textos.tarefas.concluidaEm('14/11/2026'))).toBeTruthy();
    expect(screen.queryByText(textos.tarefas.concluidaEm('15/11/2026'))).toBeNull();
    expect(
      screen.getByText(textos.tarefas.concluidaEm('14/11/2026')).props
        .accessibilityLiveRegion,
    ).not.toBe('polite');
  });

  it('nao oferece adiamento para uma tarefa concluida', async () => {
    await render(
      <ListaTarefas
        tarefas={[feita]}
        hoje="2026-11-14"
        fuso="America/Sao_Paulo"
        concluidas
      />,
    );
    expect(
      screen.queryByLabelText(textos.tarefas.adiamento.rotuloAbrir(feita.titulo)),
    ).toBeNull();
    expect(
      screen.queryByLabelText(`${textos.tarefas.detalhe.concluir}: ${feita.titulo}`),
    ).toBeNull();
  });

  it('abre somente as informações de uma tarefa concluída, sem caneta de edição', async () => {
    await render(
      <ListaTarefas
        tarefas={[feita]}
        hoje="2026-11-14"
        fuso="America/Sao_Paulo"
        concluidas
      />,
    );
    expect(
      screen.queryByTestId(`icone-editar-${feita.id}`, { includeHiddenElements: true }),
    ).toBeNull();
    await fireEvent.press(
      screen.getByLabelText(textos.tarefas.detalhe.rotuloAbrir(feita.titulo)),
    );
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/tarefa',
        params: { id: feita.id, somenteLeitura: '1' },
      }),
    );
    expect(api.editarTarefa).not.toHaveBeenCalled();
  });

  it('apresenta a mensagem especifica quando nao ha concluidas', async () => {
    await render(
      <ListaTarefas tarefas={[]} hoje="2026-11-14" fuso="America/Sao_Paulo" concluidas />,
    );
    expect(screen.getByText(textos.tarefas.concluidasVazias)).toBeTruthy();
    expect(screen.queryByText(textos.tarefas.vazio.titulo)).toBeNull();
  });

  it('continua oferecendo adiamento para uma tarefa em aberto', async () => {
    await render(
      <ListaTarefas
        tarefas={[{ ...feita, concluidaEm: null }]}
        hoje="2026-11-14"
        fuso="America/Sao_Paulo"
      />,
    );
    expect(
      screen.getByLabelText(textos.tarefas.adiamento.rotuloAbrir(feita.titulo)),
    ).toBeTruthy();
    expect(screen.queryByText(textos.tarefas.concluidaEm('14/11/2026'))).toBeNull();
  });
});

describe('Cartão de tarefa em aberto', () => {
  const aberta = {
    ...feita,
    concluidaEm: null,
    dataPlanejada: '2026-11-14',
    prazo: '2026-11-15',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  async function abrirConclusao() {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: Infinity },
      },
    });
    client.setQueryData(['tarefas', 'abertas'], [aberta]);
    client.setQueryData(['tarefas', 'concluidas'], []);
    await render(
      <QueryClientProvider client={client}>
        <ListaTarefas tarefas={[aberta]} hoje="2026-11-14" fuso="America/Sao_Paulo" />
      </QueryClientProvider>,
    );
    await fireEvent.press(
      screen.getByLabelText(`${textos.tarefas.detalhe.concluir}: ${aberta.titulo}`),
    );
    return client;
  }

  it('expande a onda do ponto do toque e só depois abre a edição', async () => {
    await render(
      <ListaTarefas tarefas={[aberta]} hoje="2026-11-14" fuso="America/Sao_Paulo" />,
    );
    expect(
      screen.getByTestId(`icone-editar-${aberta.id}`, { includeHiddenElements: true }),
    ).toBeTruthy();
    await fireEvent(screen.getByTestId(`cartao-${aberta.id}`), 'layout', {
      nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 180 } },
    });
    await fireEvent.press(
      screen.getByLabelText(`${textos.tarefas.detalhe.editar}: ${aberta.titulo}`),
      { nativeEvent: { locationX: 50, locationY: 50 } },
    );
    const alcance = Math.hypot(250, 130);
    expect(
      screen.getByTestId('onda-edicao', { includeHiddenElements: true }),
    ).toHaveStyle({ overflow: 'hidden' });
    expect(
      screen.getByTestId('circulo-onda-edicao', { includeHiddenElements: true }),
    ).toHaveStyle({
      left: 50 - alcance,
      top: 50 - alcance,
      width: alcance * 2,
      height: alcance * 2,
    });
    expect(router.push).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith({
        pathname: '/tarefa',
        params: { id: aberta.id },
      }),
    );
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByTestId('onda-edicao', { includeHiddenElements: true }),
    ).toBeNull();
    expect(screen.getByTestId(`cartao-${aberta.id}`)).toHaveStyle({
      backgroundColor: papeis.superficie,
    });
    expect(screen.queryByLabelText(textos.tarefas.nova.campoTitulo)).toBeNull();
    expect(api.concluirTarefa).not.toHaveBeenCalled();
  });

  it('o check pede confirmação sem navegar e permite cancelar', async () => {
    await abrirConclusao();
    expect(screen.getByText(textos.tarefas.detalhe.avisoConclusao)).toBeTruthy();
    expect(api.concluirTarefa).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.queryByLabelText(textos.tarefas.nova.campoTitulo)).toBeNull();
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.cancelar));
    expect(screen.queryByText(textos.tarefas.detalhe.avisoConclusao)).toBeNull();
    expect(api.concluirTarefa).not.toHaveBeenCalled();
  });

  it('conclui pelo cartão, atualiza as duas listas e mostra o retorno de sucesso', async () => {
    jest.mocked(api.concluirTarefa).mockResolvedValue(feita);
    const client = await abrirConclusao();
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.confirmarConclusao));
    expect(await screen.findByText(textos.tarefas.detalhe.concluida)).toBeTruthy();
    expect(api.concluirTarefa).toHaveBeenCalledWith(aberta.id);
    expect(client.getQueryData(['tarefas', 'abertas'])).toEqual([]);
    expect(client.getQueryData(['tarefas', 'concluidas'])).toEqual([feita]);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('não celebra nem remove a tarefa quando a API falha e permite tentar novamente', async () => {
    jest.mocked(api.concluirTarefa).mockRejectedValue(new Error('Sem rede'));
    const client = await abrirConclusao();
    await fireEvent.press(screen.getByText(textos.tarefas.detalhe.confirmarConclusao));
    expect(await screen.findByText(textos.erros.generico)).toBeTruthy();
    expect(screen.queryByText(textos.tarefas.detalhe.concluida)).toBeNull();
    expect(client.getQueryData(['tarefas', 'abertas'])).toEqual([aberta]);
    expect(screen.getByText(textos.tarefas.detalhe.confirmarConclusao)).toBeTruthy();
  });

  it('diz as datas em relação a hoje', async () => {
    await render(
      <ListaTarefas tarefas={[aberta]} hoje="2026-11-14" fuso="America/Sao_Paulo" />,
    );
    expect(screen.getByText(textos.tarefas.item.rotuloPlanejamento)).toBeTruthy();
    expect(screen.getByText('hoje · 14/11/2026')).toBeTruthy();
    expect(screen.getByText(textos.tarefas.item.rotuloLimite)).toBeTruthy();
    expect(screen.getByText('amanhã · 15/11/2026')).toBeTruthy();
  });

  it('"Adiar" abre o adiamento sem abrir o detalhe da tarefa', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { gcTime: Infinity } },
    });
    await render(
      <QueryClientProvider client={queryClient}>
        <ListaTarefas tarefas={[aberta]} hoje="2026-11-14" fuso="America/Sao_Paulo" />
      </QueryClientProvider>,
    );

    await fireEvent.press(
      screen.getByLabelText(textos.tarefas.adiamento.rotuloAbrir(feita.titulo)),
    );

    expect(router.push).not.toHaveBeenCalled();
    expect(
      screen.queryByLabelText(textos.tarefas.adiamento.rotuloAbrir(feita.titulo)),
    ).toBeNull();
  });
});
