import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { Diagnostico, RegistroDiagnosticoDto } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { textos } from '@/textos';

import { GerenciarDiagnosticos } from './gerenciar-diagnosticos';

jest.mock('@/api/endpoints', () => ({
  api: {
    diagnosticos: jest.fn(),
    registrarDiagnostico: jest.fn(),
    removerDiagnostico: jest.fn(),
  },
}));

const t = textos.diagnosticos;
const mock = api as jest.Mocked<typeof api>;
const enxaqueca: Diagnostico = { id: 'd1', nome: 'Enxaqueca', criadoEm: '2026-11-29T12:00:00.000Z' };

async function abrir(lista: Diagnostico[]) {
  mock.diagnosticos.mockResolvedValue(lista);
  mock.registrarDiagnostico.mockImplementation(async (dados: RegistroDiagnosticoDto) => ({
    ...enxaqueca,
    id: 'novo',
    nome: dados.nome,
  }));
  // gcTime infinito: sem ele o Jest espera os temporizadores de limpeza.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retry: false }, mutations: { gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={queryClient}>
      <GerenciarDiagnosticos />
    </QueryClientProvider>,
  );
}

describe('GerenciarDiagnosticos (HU34)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sem diagnósticos, diz que a lista está vazia e oferece o registro', async () => {
    await abrir([]);
    expect(await screen.findByText(t.vazio.titulo)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.adicionar })).toBeTruthy();
  });

  it('o formulário só aparece depois de tocar em adicionar, e cancelar o fecha', async () => {
    await abrir([]);
    await screen.findByRole('button', { name: t.adicionar });
    expect(screen.queryByLabelText(t.campoNome)).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: t.adicionar }));
    expect(screen.getByLabelText(t.campoNome)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.cancelar }));

    expect(screen.queryByLabelText(t.campoNome)).toBeNull();
    expect(mock.registrarDiagnostico).not.toHaveBeenCalled();
  });

  it('registra o nome digitado', async () => {
    await abrir([]);

    await fireEvent.press(await screen.findByRole('button', { name: t.adicionar }));
    await fireEvent.changeText(screen.getByLabelText(t.campoNome), '  Hipotireoidismo ');
    await fireEvent.press(screen.getByRole('button', { name: t.salvar }));

    await waitFor(() =>
      expect(mock.registrarDiagnostico).toHaveBeenCalledWith({ nome: 'Hipotireoidismo' }),
    );
    expect(await screen.findByText(t.registrado)).toBeTruthy();
    // Como nas medicações: salvar fecha o formulário.
    expect(screen.queryByLabelText(t.campoNome)).toBeNull();
  });

  it('tocar num exemplo preenche o nome, e salvar registra esse nome', async () => {
    await abrir([]);

    await fireEvent.press(await screen.findByRole('button', { name: t.adicionar }));
    await fireEvent.press(screen.getByRole('button', { name: 'Hipertensão' }));
    expect(screen.getByLabelText(t.campoNome).props.value).toBe('Hipertensão');
    await fireEvent.press(screen.getByRole('button', { name: t.salvar }));

    await waitFor(() =>
      expect(mock.registrarDiagnostico).toHaveBeenCalledWith({ nome: 'Hipertensão' }),
    );
  });

  it('não oferece como exemplo um diagnóstico já registrado', async () => {
    await abrir([enxaqueca]);
    await fireEvent.press(await screen.findByRole('button', { name: t.adicionar }));
    expect(screen.getByText('Enxaqueca')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Enxaqueca' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Diabetes' })).toBeTruthy();
  });

  it('sem nome, avisa o que falta e não chama a API', async () => {
    await abrir([]);

    await fireEvent.press(await screen.findByRole('button', { name: t.adicionar }));
    await fireEvent.press(screen.getByRole('button', { name: t.salvar }));

    expect(await screen.findByText(t.nomeVazio)).toBeTruthy();
    expect(mock.registrarDiagnostico).not.toHaveBeenCalled();
  });

  it('remover pede confirmação, e cancelar mantém o diagnóstico', async () => {
    await abrir([enxaqueca]);

    await fireEvent.press(await screen.findByRole('button', { name: t.rotuloRemover('Enxaqueca') }));
    expect(screen.getByText(t.avisoRemocao('Enxaqueca'))).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: t.cancelar }));

    expect(mock.removerDiagnostico).not.toHaveBeenCalled();
    expect(screen.queryByText(t.avisoRemocao('Enxaqueca'))).toBeNull();
  });

  it('confirmar a remoção chama a API para aquele diagnóstico', async () => {
    mock.removerDiagnostico.mockResolvedValue(undefined);
    await abrir([enxaqueca]);

    await fireEvent.press(await screen.findByRole('button', { name: t.rotuloRemover('Enxaqueca') }));
    mock.diagnosticos.mockResolvedValue([]);
    await fireEvent.press(screen.getByRole('button', { name: t.confirmarRemocao }));

    await waitFor(() => expect(mock.removerDiagnostico).toHaveBeenCalledWith('d1'));
    expect(await screen.findByText(t.removido)).toBeTruthy();
  });
});
