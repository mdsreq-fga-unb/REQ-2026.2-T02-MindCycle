import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AppState, Linking } from 'react-native';
import type { PreferenciasNotificacao } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { textos } from '@/textos';

import { agendadorDoAparelho } from './agendador';
import { registroDoAparelho } from './registro';
import { SecaoNotificacoes } from './secao-notificacoes';

jest.mock('expo-notifications', () => ({}));
jest.mock('@/api/endpoints', () => ({
  api: { preferenciasNotificacao: jest.fn(), atualizarPreferenciasNotificacao: jest.fn() },
}));
jest.mock('./agendador', () => ({
  agendadorDoAparelho: {
    permissao: jest.fn(),
    pedirPermissao: jest.fn(),
    agendar: jest.fn(),
    cancelar: jest.fn(),
    pendentes: jest.fn(),
    cancelarTodos: jest.fn(),
  },
}));
jest.mock('./registro', () => {
  const real = jest.requireActual<typeof import('./registro')>('./registro');
  return { ...real, registroDoAparelho: real.criarRegistroEmMemoria() };
});

const t = textos.notificacoes;
const consultar = jest.mocked(api.preferenciasNotificacao);
const atualizar = jest.mocked(api.atualizarPreferenciasNotificacao);
const agendador = jest.mocked(agendadorDoAparelho);

const prefs = (ativas: boolean, detalhesDoCiclo: boolean): PreferenciasNotificacao => ({
  ativas,
  detalhesDoCiclo,
  atualizadoEm: null,
});

const novoCliente = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } },
  });

async function abrir() {
  await render(
    <QueryClientProvider client={novoCliente()}>
      <SecaoNotificacoes />
    </QueryClientProvider>,
  );
  return {
    ativas: await screen.findByLabelText(t.ativas),
    detalhes: screen.getByLabelText(t.detalhes),
  };
}

describe('Gerenciar notificações na aba Conta (HU29)', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    agendador.permissao.mockResolvedValue('pode-pedir');
    agendador.cancelarTodos.mockResolvedValue();
    atualizar.mockImplementation(async (dados) => ({ ...dados, atualizadoEm: 'agora' }));
  });

  it('começa com tudo desligado e sem pedir permissão', async () => {
    consultar.mockResolvedValue(prefs(false, false));
    const { ativas, detalhes } = await abrir();
    expect(ativas.props.value).toBe(false);
    expect(detalhes.props.value).toBe(false);
    expect(agendador.pedirPermissao).not.toHaveBeenCalled();
  });

  it('ao ligar, pede a permissão nativa e grava a preferência', async () => {
    consultar.mockResolvedValue(prefs(false, false));
    agendador.pedirPermissao.mockResolvedValue('concedida');
    const { ativas } = await abrir();
    await fireEvent(ativas, 'valueChange', true);
    await waitFor(() =>
      expect(atualizar).toHaveBeenCalledWith({ ativas: true, detalhesDoCiclo: false }),
    );
    expect(agendador.pedirPermissao).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(t.bloqueadas)).toBeNull();
  });

  it('com a permissão negada, mantém ligada, explica e oferece as configurações', async () => {
    consultar.mockResolvedValue(prefs(false, false));
    agendador.pedirPermissao.mockResolvedValue('bloqueada');
    const abrirConfiguracoes = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    const { ativas } = await abrir();
    await fireEvent(ativas, 'valueChange', true);

    expect(await screen.findByText(t.bloqueadas)).toBeTruthy();
    expect(atualizar).toHaveBeenCalledWith({ ativas: true, detalhesDoCiclo: false });
    await fireEvent.press(screen.getByText(t.abrirConfiguracoes));
    expect(abrirConfiguracoes).toHaveBeenCalled();
  });

  it('com o diálogo fechado sem resposta, permite pedir a permissão de novo', async () => {
    consultar.mockResolvedValue(prefs(false, false));
    agendador.pedirPermissao
      .mockResolvedValueOnce('pode-pedir')
      .mockResolvedValueOnce('concedida');
    const { ativas } = await abrir();
    await fireEvent(ativas, 'valueChange', true);

    await fireEvent.press(await screen.findByText(t.tentarPermissao));
    expect(agendador.pedirPermissao).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(screen.queryByText(t.tentarPermissao)).toBeNull());
    expect(atualizar).toHaveBeenCalledTimes(1);
  });

  it('bloqueada no sistema, não oferece um pedido que não abre diálogo', async () => {
    consultar.mockResolvedValue(prefs(true, false));
    agendador.permissao.mockResolvedValue('bloqueada');
    await abrir();
    expect(await screen.findByText(t.bloqueadas)).toBeTruthy();
    expect(screen.queryByText(t.tentarPermissao)).toBeNull();
    expect(screen.getByText(t.abrirConfiguracoes)).toBeTruthy();
  });

  it('se o sistema deixa de mostrar o diálogo ao tentar de novo, abre as configurações', async () => {
    consultar.mockResolvedValue(prefs(true, false));
    agendador.permissao.mockResolvedValue('pode-pedir');
    agendador.pedirPermissao.mockResolvedValue('bloqueada');
    const abrirConfiguracoes = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await abrir();

    await fireEvent.press(await screen.findByText(t.tentarPermissao));

    await waitFor(() => expect(abrirConfiguracoes).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(t.bloqueadas)).toBeTruthy();
    expect(screen.queryByText(t.tentarPermissao)).toBeNull();
  });

  it('revogada nas configurações, avisa do bloqueio ao abrir a tela', async () => {
    consultar.mockResolvedValue(prefs(true, false));
    agendador.permissao.mockResolvedValue('bloqueada');
    await abrir();
    expect(await screen.findByText(t.bloqueadas)).toBeTruthy();
  });

  it('ao desligar, cancela os agendamentos deste aparelho na hora', async () => {
    consultar.mockResolvedValue(prefs(true, true));
    agendador.permissao.mockResolvedValue('concedida');
    const { ativas } = await abrir();
    await fireEvent(ativas, 'valueChange', false);
    await waitFor(() =>
      expect(atualizar).toHaveBeenCalledWith({ ativas: false, detalhesDoCiclo: true }),
    );
    expect(agendador.cancelarTodos).toHaveBeenCalled();
    expect(agendador.pedirPermissao).not.toHaveBeenCalled();
  });

  it('desligar os detalhes reescreve na hora o aviso já agendado, antes da API responder', async () => {
    consultar.mockResolvedValue(prefs(true, true));
    agendador.permissao.mockResolvedValue('concedida');
    agendador.pendentes.mockResolvedValue(['resumo']);
    atualizar.mockImplementation(() => new Promise(() => {}));
    await registroDoAparelho.limpar();
    await registroDoAparelho.guardar({
      conteudo: {
        tipo: 'resumo',
        neutro: { titulo: 'Seu dia', corpo: 'Seu plano de hoje está pronto.' },
        comDetalhes: { titulo: 'Seu dia', corpo: 'Fase lútea, disposição baixa.' },
      },
      em: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    });
    const { detalhes } = await abrir();

    await fireEvent(detalhes, 'valueChange', false);

    await waitFor(() =>
      expect(agendador.agendar).toHaveBeenCalledWith(
        { titulo: 'Seu dia', corpo: 'Seu plano de hoje está pronto.', dados: { tipo: 'resumo' } },
        expect.anything(),
        'resumo',
      ),
    );
    expect(agendador.cancelar).toHaveBeenCalledWith('resumo');
    await registroDoAparelho.limpar();
  });

  it('liga os detalhes do ciclo sem mexer nas notificações', async () => {
    consultar.mockResolvedValue(prefs(true, false));
    agendador.permissao.mockResolvedValue('concedida');
    const { detalhes } = await abrir();
    await fireEvent(detalhes, 'valueChange', true);
    await waitFor(() =>
      expect(atualizar).toHaveBeenCalledWith({ ativas: true, detalhesDoCiclo: true }),
    );
    expect(agendador.cancelarTodos).not.toHaveBeenCalled();
  });

  it('relê a permissão ao voltar ao app e tira o aviso se ela foi liberada', async () => {
    consultar.mockResolvedValue(prefs(true, false));
    agendador.permissao.mockResolvedValue('bloqueada');
    const ouvintes: ((estado: string) => void)[] = [];
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_tipo, ouvinte) => {
      ouvintes.push(ouvinte as (estado: string) => void);
      return { remove: jest.fn() } as never;
    });
    await abrir();
    expect(await screen.findByText(t.bloqueadas)).toBeTruthy();

    agendador.permissao.mockResolvedValue('concedida');
    ouvintes.forEach((ouvinte) => ouvinte('active'));
    await waitFor(() => expect(screen.queryByText(t.bloqueadas)).toBeNull());
  });

  it('se o pedido nativo de permissão falhar, ainda grava a preferência', async () => {
    consultar.mockResolvedValue(prefs(false, false));
    agendador.pedirPermissao.mockRejectedValue(new Error('módulo nativo'));
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const { ativas } = await abrir();
    await fireEvent(ativas, 'valueChange', true);
    await waitFor(() =>
      expect(atualizar).toHaveBeenCalledWith({ ativas: true, detalhesDoCiclo: false }),
    );
  });

  it('enquanto salva, os interruptores ficam desabilitados e um segundo toque não envia', async () => {
    consultar.mockResolvedValue(prefs(true, false));
    agendador.permissao.mockResolvedValue('concedida');
    atualizar.mockImplementation(() => new Promise(() => {}));
    const { detalhes } = await abrir();
    await fireEvent(detalhes, 'valueChange', true);
    await waitFor(() => expect(screen.getByLabelText(t.detalhes).props.disabled).toBe(true));
    await fireEvent(screen.getByLabelText(t.detalhes), 'valueChange', false);
    expect(atualizar).toHaveBeenCalledTimes(1);
  });

  it('se a API falhar, mostra o aviso para tentar de novo', async () => {
    consultar.mockResolvedValue(prefs(true, false));
    atualizar.mockRejectedValue(new Error('sem rede'));
    const { detalhes } = await abrir();
    await fireEvent(detalhes, 'valueChange', true);
    expect(await screen.findByText(t.erro)).toBeTruthy();
  });
});
