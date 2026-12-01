import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { motivosAdiamento, type Tarefa } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { textos } from '@/textos';
import { FormularioAdiamento } from './formulario-adiamento';

jest.mock('@/api/endpoints', () => ({ api: { adiarTarefa: jest.fn() } }));

const tarefa: Tarefa = {
  id: 'tarefa',
  titulo: 'Preparar apresentação',
  prazo: '2026-11-20',
  dataPlanejada: '2026-11-15',
  prioridade: 2,
  energia: 1,
  duracaoMinutos: 30,
  criadaEm: '2026-11-15T12:00:00Z',
  concluidaEm: null,
};

describe('Adiamento com motivo e datas distintas', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  async function abrir() {
    const client = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: Infinity },
      },
    });
    const aoCancelar = jest.fn();
    const aoConcluir = jest.fn();
    await render(
      <QueryClientProvider client={client}>
        <FormularioAdiamento
          tarefa={tarefa}
          hoje="2026-11-15"
          aoCancelar={aoCancelar}
          aoConcluir={aoConcluir}
        />
      </QueryClientProvider>,
    );
    return { aoCancelar, aoConcluir, client };
  }

  it('mantém apenas o campo da nova data e uma linha sobre a data limite', async () => {
    await abrir();
    expect(screen.getByLabelText(textos.tarefas.adiamento.campoData).props.value).toBe(
      '16/11/2026',
    );
    expect(screen.queryByText('16/11/2026')).toBeNull();
    expect(screen.getByText(textos.tarefas.adiamento.limiteMantido('20/11/2026'))).toBeTruthy();
    expect(screen.getAllByRole('radio')).toHaveLength(motivosAdiamento.length);
    expect(screen.queryByRole('radio', { name: 'Prefiro não detalhar' })).toBeNull();
  });

  it('adia sem motivo: informar é opcional e não vira cobrança (HU18)', async () => {
    jest.mocked(api.adiarTarefa).mockResolvedValue({ ...tarefa, dataPlanejada: '2026-11-16' });
    await abrir();
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.salvar));
    await waitFor(() =>
      expect(api.adiarTarefa).toHaveBeenCalledWith(tarefa.id, { dataPlanejada: '2026-11-16' }),
    );
  });

  it('tocar de novo no motivo escolhido desmarca', async () => {
    await abrir();
    const pausa = () =>
      screen.getByRole('radio', { name: textos.tarefas.adiamento.motivos.pausa });
    await fireEvent.press(pausa());
    expect(pausa().props.accessibilityState.checked).toBe(true);
    await fireEvent.press(pausa());
    expect(pausa().props.accessibilityState.checked).toBe(false);
  });

  it.each(motivosAdiamento)(
    'envia o motivo %s junto da data e atualiza o cache',
    async (motivo) => {
      const atualizada = { ...tarefa, dataPlanejada: '2026-11-16' };
      jest.mocked(api.adiarTarefa).mockResolvedValue(atualizada);
      const { aoConcluir } = await abrir();
      await fireEvent.press(
        screen.getByRole('radio', {
          name: textos.tarefas.adiamento.motivos[motivo],
        }),
      );
      if (motivo === 'outro') {
        await fireEvent.changeText(
          screen.getByLabelText(textos.tarefas.adiamento.campoMotivo),
          '  Outro compromisso  ',
        );
      }
      await fireEvent.press(screen.getByText(textos.tarefas.adiamento.salvar));
      await waitFor(() => expect(aoConcluir).toHaveBeenCalledWith(atualizada));
      expect(api.adiarTarefa).toHaveBeenCalledWith(tarefa.id, {
        dataPlanejada: '2026-11-16',
        motivo,
        ...(motivo === 'outro' ? { descricaoMotivo: 'Outro compromisso' } : {}),
      });
    },
  );

  it('exige texto em Outro motivo e não envia rascunho ao trocar para uma opção pronta', async () => {
    jest.mocked(api.adiarTarefa).mockResolvedValue({ ...tarefa, dataPlanejada: '2026-11-16' });
    await abrir();
    await fireEvent.press(
      screen.getByRole('radio', { name: textos.tarefas.adiamento.motivos.outro }),
    );
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.salvar));
    expect(screen.getByText(textos.tarefas.adiamento.textoObrigatorio)).toBeTruthy();
    expect(api.adiarTarefa).not.toHaveBeenCalled();
    await fireEvent.changeText(
      screen.getByLabelText(textos.tarefas.adiamento.campoMotivo),
      'Texto pessoal',
    );
    await fireEvent.press(
      screen.getByRole('radio', { name: textos.tarefas.adiamento.motivos.pausa }),
    );
    expect(screen.queryByLabelText(textos.tarefas.adiamento.campoMotivo)).toBeNull();
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.salvar));
    await waitFor(() =>
      expect(api.adiarTarefa).toHaveBeenCalledWith(tarefa.id, {
        dataPlanejada: '2026-11-16',
        motivo: 'pausa',
      }),
    );
  });

  it('avisa antes de confirmar uma data depois do limite, sem mudar o prazo', async () => {
    await abrir();
    await fireEvent.changeText(
      screen.getByLabelText(textos.tarefas.adiamento.campoData),
      '25/11/2026',
    );
    expect(screen.getByText(textos.tarefas.adiamento.depoisDoLimite)).toBeTruthy();
    expect(screen.getByText(textos.tarefas.adiamento.limiteMantido('20/11/2026'))).toBeTruthy();
  });

  it.each(['2026', '30/02/2026', '15/11/2026', '14/11/2026'])(
    'recusa a data inválida %s',
    async (data) => {
      await abrir();
      await fireEvent.press(
        screen.getByRole('radio', {
          name: textos.tarefas.adiamento.motivos.pausa,
        }),
      );
      await fireEvent.changeText(
        screen.getByLabelText(textos.tarefas.adiamento.campoData),
        data,
      );
      await fireEvent.press(screen.getByText(textos.tarefas.adiamento.salvar));
      expect(api.adiarTarefa).not.toHaveBeenCalled();
    },
  );

  it('cancela sem alterar a tarefa', async () => {
    const { aoCancelar } = await abrir();
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.cancelar));
    expect(aoCancelar).toHaveBeenCalledTimes(1);
    expect(api.adiarTarefa).not.toHaveBeenCalled();
  });

  it('não duplica o pedido nem permite cancelar enquanto salva', async () => {
    jest.mocked(api.adiarTarefa).mockImplementation(() => new Promise(() => {}));
    const { aoCancelar } = await abrir();
    await fireEvent.press(
      screen.getByRole('radio', {
        name: textos.tarefas.adiamento.motivos.pausa,
      }),
    );
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.salvar));
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.cancelar));
    expect(aoCancelar).not.toHaveBeenCalled();
    expect(api.adiarTarefa).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(textos.tarefas.adiamento.campoData).props.editable).toBe(
      false,
    );
    expect(
      screen.getByRole('radio', {
        name: textos.tarefas.adiamento.motivos.pausa,
      }).props.accessibilityState.disabled,
    ).toBe(true);
  });

  it('confirma mesmo quando a reconsulta da lista demora', async () => {
    const atualizada = { ...tarefa, dataPlanejada: '2026-11-16' };
    jest.mocked(api.adiarTarefa).mockResolvedValue(atualizada);
    const { aoConcluir, client } = await abrir();
    jest
      .spyOn(client, 'invalidateQueries')
      .mockImplementation(() => new Promise<void>(() => {}));
    await fireEvent.press(
      screen.getByRole('radio', {
        name: textos.tarefas.adiamento.motivos.pausa,
      }),
    );
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.salvar));
    await waitFor(() => expect(aoConcluir).toHaveBeenCalledWith(atualizada));
  });

  it('preserva a escolha e a data quando a API falha e permite tentar de novo', async () => {
    jest.mocked(api.adiarTarefa).mockRejectedValueOnce(new Error('Sem rede'));
    const { aoConcluir } = await abrir();
    await fireEvent.press(
      screen.getByRole('radio', {
        name: textos.tarefas.adiamento.motivos.pausa,
      }),
    );
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.salvar));
    await waitFor(() => expect(api.adiarTarefa).toHaveBeenCalledTimes(1));
    expect(aoConcluir).not.toHaveBeenCalled();
    expect(
      screen.getByRole('radio', {
        name: textos.tarefas.adiamento.motivos.pausa,
      }).props.accessibilityState.checked,
    ).toBe(true);
    jest.mocked(api.adiarTarefa).mockResolvedValue({ ...tarefa, dataPlanejada: '2026-11-16' });
    await waitFor(() => expect(screen.getByText(textos.tarefas.adiamento.salvar)).toBeTruthy());
    await fireEvent.press(screen.getByText(textos.tarefas.adiamento.salvar));
    await waitFor(() => expect(aoConcluir).toHaveBeenCalledTimes(1));
  });
});
