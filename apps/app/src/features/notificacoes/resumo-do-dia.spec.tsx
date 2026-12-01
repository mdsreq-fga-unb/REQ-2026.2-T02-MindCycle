import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react-native';
import {
  FASES,
  type Ciclo,
  type NotificacaoComposta,
  type PreferenciasNotificacao,
  type Tarefa,
} from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { chaveTarefas } from '@/features/tarefas/consulta';
import { textos } from '@/textos';

import { agendadorDoAparelho } from './agendador';
import { conteudoResumo, idResumo, tarefasPrevistas, useAgendarResumo } from './resumo-do-dia';
import { registroDoAparelho } from './registro';

jest.mock('expo-notifications', () => ({}));
jest.mock('@/api/endpoints', () => ({
  api: { preferenciasNotificacao: jest.fn(), tarefas: jest.fn(), ciclo: jest.fn() },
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

const t = textos.notificacoes.resumo;
const agendador = jest.mocked(agendadorDoAparelho);
const consultar = {
  preferencias: jest.mocked(api.preferenciasNotificacao),
  tarefas: jest.mocked(api.tarefas),
  ciclo: jest.mocked(api.ciclo),
};

// 30/11/2026, 9h no fuso do aparelho; um teste muda para depois das 10h.
const AGORA = new Date(2026, 10, 30, 9, 0);
let agora = AGORA;

// Início em 20/11, ciclo de 28 dias: 30/11 e 01/12 caem na fase folicular.
const CICLO: Ciclo = {
  inicios: [{ id: 'i1', data: '2026-11-20' }],
  perfil: { duracaoMedia: 28, irregular: false },
  situacao: { estimada: true, diaDoCiclo: 11, fase: 'folicular', duracao: 28 },
};

function tarefa(
  titulo: string,
  dataPlanejada: string,
  prazo: string,
  extra: Partial<Tarefa> = {},
): Tarefa {
  return {
    id: titulo,
    titulo,
    prazo,
    prioridade: 2,
    energia: 2,
    duracaoMinutos: null,
    dataPlanejada,
    criadaEm: '2026-11-20T12:00:00.000Z',
    concluidaEm: null,
    ...extra,
  };
}

const REUNIAO = tarefa('Reunião do projeto', '2026-11-30', '2026-11-30', { prioridade: 3 });
const MESA = tarefa('Organizar a mesa', '2026-11-30', '2026-12-02', { prioridade: 1 });
const ATRASADA = tarefa('Revisar o relatório', '2026-11-28', '2026-11-28');
const AMANHA = tarefa('Comprar o presente', '2026-12-01', '2026-12-01');
const FEITA = tarefa('Responder e-mails', '2026-11-30', '2026-11-30', {
  concluidaEm: '2026-11-30T11:00:00.000Z',
});
const TAREFAS = [MESA, AMANHA, REUNIAO, FEITA, ATRASADA];

function preferencias(ativas: boolean, detalhesDoCiclo: boolean): PreferenciasNotificacao {
  return { ativas, detalhesDoCiclo, atualizadoEm: 'x' };
}

function Agenda() {
  useAgendarResumo(() => agora);
  return null;
}

async function abrirApp() {
  const cliente = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={cliente}>
      <Agenda />
    </QueryClientProvider>,
  );
  return cliente;
}

/** O último resumo agendado para um horário. */
async function agendadoAs(hora: number) {
  const doHorario = () => agendador.agendar.mock.calls.filter(([, , id]) => id === idResumo(hora));
  await waitFor(() => expect(doHorario().length).toBeGreaterThan(0));
  const [notificacao, gatilho] = doHorario().at(-1)!;
  return { notificacao: notificacao as NotificacaoComposta, em: gatilho.em };
}

describe('tarefasPrevistas (HU14)', () => {
  it('traz as abertas do dia e as atrasadas, sem as concluídas nem as de outro dia', () => {
    expect(tarefasPrevistas(TAREFAS, '2026-11-30')).toEqual([ATRASADA, REUNIAO, MESA]);
  });

  it('no dia seguinte, as abertas de hoje continuam previstas, junto com as de amanhã', () => {
    expect(tarefasPrevistas(TAREFAS, '2026-12-01')).toEqual([ATRASADA, REUNIAO, AMANHA, MESA]);
  });

  it('no mesmo prazo, a de prioridade maior vem antes', () => {
    const baixa = tarefa('Baixa', '2026-11-30', '2026-11-30', { prioridade: 1 });
    const alta = tarefa('Alta', '2026-11-30', '2026-11-30', { prioridade: 3 });
    expect(tarefasPrevistas([baixa, alta], '2026-11-30')).toEqual([alta, baixa]);
  });
});

describe('conteudoResumo (HU14, RNF01)', () => {
  it('lista todas as tarefas do dia', () => {
    const { neutro } = conteudoResumo([ATRASADA, REUNIAO, MESA], null);
    expect(neutro.corpo).toBe(
      '3 tarefas para hoje: Revisar o relatório, Reunião do projeto e Organizar a mesa.',
    );
    expect(conteudoResumo([MESA], null).neutro.corpo).toBe('1 tarefa para hoje: Organizar a mesa.');
  });

  it('sem tarefas, diz que nada está previsto', () => {
    expect(conteudoResumo([], CICLO.situacao).neutro.corpo).toBe(t.semTarefas);
  });

  it('o texto neutro não cita fase, sintomas nem disposição', () => {
    const { neutro } = conteudoResumo([REUNIAO], CICLO.situacao);
    const texto = `${neutro.titulo} ${neutro.corpo}`.toLowerCase();
    for (const proibida of ['fase', 'sintoma', 'disposição', 'ciclo', 'menstrua', ...FASES]) {
      expect(texto).not.toContain(proibida);
    }
    for (const nome of Object.values(textos.ciclo.fases.porFase)) {
      expect(texto).not.toContain(nome.nome.toLowerCase());
    }
  });

  it('com a fase estimada, o texto com detalhes traz a fase e as mesmas tarefas', () => {
    const { neutro, comDetalhes } = conteudoResumo([REUNIAO], CICLO.situacao);
    expect(comDetalhes?.corpo).toBe(t.comFase('folicular', neutro.corpo));
    expect(comDetalhes?.corpo).toContain('estimativa');
    expect(comDetalhes?.corpo).toContain('Reunião do projeto');
  });

  it('sem fase estimada, só existe o texto neutro', () => {
    expect(
      conteudoResumo([REUNIAO], { estimada: false, motivo: 'irregular', diaDoCiclo: 4 }).comDetalhes,
    ).toBeUndefined();
  });
});

describe('useAgendarResumo (HU14)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    agora = AGORA;
    agendador.permissao.mockResolvedValue('concedida');
    agendador.agendar.mockImplementation(async (_n, _g, id) => id);
    agendador.cancelar.mockResolvedValue();
    agendador.pendentes.mockResolvedValue([]);
    consultar.ciclo.mockResolvedValue(CICLO);
    consultar.tarefas.mockResolvedValue(TAREFAS);
  });

  afterEach(async () => {
    await registroDoAparelho.limpar();
  });

  it('antes das 10h, agenda os resumos das 10h e das 18h de hoje com as tarefas de hoje', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    await abrirApp();
    const manha = await agendadoAs(10);
    const tarde = await agendadoAs(18);
    expect(manha.em).toEqual(new Date(2026, 10, 30, 10, 0));
    expect(tarde.em).toEqual(new Date(2026, 10, 30, 18, 0));
    const esperado = '3 tarefas para hoje: Revisar o relatório, Reunião do projeto e Organizar a mesa.';
    expect(manha.notificacao.corpo).toBe(esperado);
    expect(tarde.notificacao.corpo).toBe(esperado);
    expect(manha.notificacao.dados).toEqual({ tipo: 'resumo' });
  });

  it('depois das 10h, o das 10h é o de amanhã, com as tarefas de amanhã', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    agora = new Date(2026, 10, 30, 12, 0);
    await abrirApp();
    const manha = await agendadoAs(10);
    expect(manha.em).toEqual(new Date(2026, 11, 1, 10, 0));
    expect(manha.notificacao.corpo).toContain('4 tarefas para hoje');
    expect(manha.notificacao.corpo).toContain('Comprar o presente');
    expect((await agendadoAs(18)).em).toEqual(new Date(2026, 10, 30, 18, 0));
  });

  it('uma tarefa nova refaz o resumo que ainda não saiu', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    const cliente = await abrirApp();
    await agendadoAs(18);
    const nova = tarefa('Ligar para a médica', '2026-11-30', '2026-11-30');
    await act(async () => {
      cliente.setQueryData([...chaveTarefas, 'abertas'], [...TAREFAS, nova]);
    });
    await waitFor(async () =>
      expect((await agendadoAs(18)).notificacao.corpo).toContain('Ligar para a médica'),
    );
  });

  it('o reajuste da HU15 refaz o resumo: a tarefa passada para amanhã sai do de hoje', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    const cliente = await abrirApp();
    expect((await agendadoAs(18)).notificacao.corpo).toContain('Organizar a mesa');

    // O reajuste passou "Organizar a mesa" para amanhã; o plano do dia invalida
    // a lista de abertas (plano-do-dia/consulta.ts), como faz no app.
    const movida = { ...MESA, dataPlanejada: '2026-12-01' };
    consultar.tarefas.mockResolvedValue([movida, AMANHA, REUNIAO, FEITA, ATRASADA]);
    await act(async () => {
      await cliente.invalidateQueries({ queryKey: [...chaveTarefas, 'abertas'], exact: true });
    });

    await waitFor(async () =>
      expect((await agendadoAs(18)).notificacao.corpo).toBe(
        '2 tarefas para hoje: Revisar o relatório e Reunião do projeto.',
      ),
    );
  });

  it('com a consulta das tarefas em erro, não agenda com a lista antiga do cache', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    const cliente = await abrirApp();
    await agendadoAs(18);
    const chamadas = agendador.agendar.mock.calls.length;

    consultar.tarefas.mockRejectedValue(new Error('sem conexão'));
    await act(async () => {
      await cliente.refetchQueries({ queryKey: [...chaveTarefas, 'abertas'], exact: true });
    });
    // Outra mudança que refaria o resumo: o ciclo chega de novo.
    await act(async () => {
      cliente.setQueryData(['ciclo'], { ...CICLO });
    });

    // O agendamento passa por uma fila assíncrona (HU29): espera ela esvaziar.
    await act(() => new Promise((resolver) => setTimeout(resolver, 50)));

    expect(cliente.getQueryState([...chaveTarefas, 'abertas'])?.status).toBe('error');
    expect(agendador.agendar.mock.calls.length).toBe(chamadas);
  });

  it('com as informações do ciclo desligadas, o resumo agendado é o neutro (RNF01)', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    await abrirApp();
    expect((await agendadoAs(10)).notificacao.corpo).not.toMatch(/fase|folicular/i);
  });

  it('com as informações do ciclo ligadas, mostra a fase do dia do disparo', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, true));
    await abrirApp();
    await waitFor(async () =>
      expect((await agendadoAs(10)).notificacao.corpo).toMatch(/^Fase folicular \(estimativa\)\. 3 tarefas/),
    );
  });

  it('com as notificações desligadas, não agenda nem busca tarefas e ciclo', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(false, false));
    await abrirApp();
    await waitFor(() => expect(consultar.preferencias).toHaveBeenCalled());
    expect(agendador.agendar).not.toHaveBeenCalled();
    expect(consultar.tarefas).not.toHaveBeenCalled();
    expect(consultar.ciclo).not.toHaveBeenCalled();
  });

  it('sem a lista de tarefas, não agenda um resumo incompleto', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    consultar.tarefas.mockRejectedValue(new Error('sem conexão'));
    await abrirApp();
    await waitFor(() => expect(consultar.tarefas).toHaveBeenCalled());
    await waitFor(() => expect(consultar.ciclo).toHaveBeenCalled());
    expect(agendador.agendar).not.toHaveBeenCalled();
  });
});
