import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { CadastroMedicacaoDto, Medicacao } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { textos } from '@/textos';

import { GerenciarMedicacoes } from './gerenciar-medicacoes';

jest.mock('@/api/endpoints', () => ({
  api: {
    medicacoes: jest.fn(),
    cadastrarMedicacao: jest.fn(),
    alterarMedicacao: jest.fn(),
    excluirMedicacao: jest.fn(),
  },
}));

const t = textos.medicacoes;
const mock = api as jest.Mocked<typeof api>;
const losartana: Medicacao = {
  id: 'a1',
  nome: 'Losartana',
  uso: 'diario',
  criadaEm: '2026-11-29T12:00:00.000Z',
};

async function abrir(lista: Medicacao[]) {
  mock.medicacoes.mockResolvedValue(lista);
  // gcTime infinito: sem ele o Jest espera os temporizadores de limpeza.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retry: false }, mutations: { gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={queryClient}>
      <GerenciarMedicacoes />
    </QueryClientProvider>,
  );
}

describe('GerenciarMedicacoes (HU30)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sem medicações, diz que a lista está vazia e oferece o cadastro', async () => {
    await abrir([]);
    expect(await screen.findByText(t.vazio.titulo)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.adicionar })).toBeTruthy();
  });

  it('mostra cada medicação com o nome e o tipo de uso', async () => {
    await abrir([losartana, { ...losartana, id: 'b2', nome: 'Dipirona', uso: 'esporadico' }]);
    expect(await screen.findByText('Losartana')).toBeTruthy();
    expect(screen.getByText(t.usoNaLista.diario)).toBeTruthy();
    expect(screen.getByText('Dipirona')).toBeTruthy();
    expect(screen.getByText(t.usoNaLista.esporadico)).toBeTruthy();
  });

  it('cadastra com o nome e o uso escolhidos', async () => {
    mock.cadastrarMedicacao.mockImplementation(async (dados: CadastroMedicacaoDto) => ({
      ...losartana,
      ...dados,
    }));
    await abrir([]);

    await fireEvent.press(await screen.findByRole('button', { name: t.adicionar }));
    await fireEvent.changeText(screen.getByLabelText(t.campoNome), '  Losartana ');
    await fireEvent.press(screen.getByRole('radio', { name: t.usos.diario }));
    await fireEvent.press(screen.getByRole('button', { name: t.salvarNova }));

    await waitFor(() =>
      expect(mock.cadastrarMedicacao).toHaveBeenCalledWith({ nome: 'Losartana', uso: 'diario' }),
    );
    expect(await screen.findByText(t.cadastrada)).toBeTruthy();
  });

  it('sem o tipo de uso, avisa o que falta e não chama a API', async () => {
    await abrir([]);

    await fireEvent.press(await screen.findByRole('button', { name: t.adicionar }));
    await fireEvent.changeText(screen.getByLabelText(t.campoNome), 'Losartana');
    await fireEvent.press(screen.getByRole('button', { name: t.salvarNova }));

    expect(await screen.findByText(t.usoVazio)).toBeTruthy();
    expect(mock.cadastrarMedicacao).not.toHaveBeenCalled();
  });

  it('alterar envia os dados novos para a mesma medicação', async () => {
    mock.alterarMedicacao.mockImplementation(async (id: string, dados: CadastroMedicacaoDto) => ({
      ...losartana,
      id,
      ...dados,
    }));
    await abrir([losartana]);

    await fireEvent.press(await screen.findByRole('button', { name: t.rotuloAlterar('Losartana') }));
    expect(screen.getByLabelText(t.campoNome).props.value).toBe('Losartana');
    await fireEvent.changeText(screen.getByLabelText(t.campoNome), 'Losartana 50 mg');
    await fireEvent.press(screen.getByRole('radio', { name: t.usos.esporadico }));
    await fireEvent.press(screen.getByRole('button', { name: t.salvarAlteracao }));

    await waitFor(() =>
      expect(mock.alterarMedicacao).toHaveBeenCalledWith('a1', {
        nome: 'Losartana 50 mg',
        uso: 'esporadico',
      }),
    );
    expect(mock.cadastrarMedicacao).not.toHaveBeenCalled();
  });

  it('excluir pede confirmação, e cancelar mantém a medicação', async () => {
    await abrir([losartana]);

    await fireEvent.press(await screen.findByRole('button', { name: t.rotuloExcluir('Losartana') }));
    expect(screen.getByText(t.avisoExclusao('Losartana'))).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.cancelar }));

    expect(mock.excluirMedicacao).not.toHaveBeenCalled();
    expect(screen.queryByText(t.avisoExclusao('Losartana'))).toBeNull();
    expect(screen.getByText('Losartana')).toBeTruthy();
  });

  it('confirmar a exclusão chama a API para aquela medicação', async () => {
    mock.excluirMedicacao.mockResolvedValue(undefined);
    await abrir([losartana]);

    await fireEvent.press(await screen.findByRole('button', { name: t.rotuloExcluir('Losartana') }));
    mock.medicacoes.mockResolvedValue([]);
    await fireEvent.press(screen.getByRole('button', { name: t.confirmarExclusao }));

    await waitFor(() => expect(mock.excluirMedicacao).toHaveBeenCalledWith('a1'));
    expect(await screen.findByText(t.excluida)).toBeTruthy();
  });
});
