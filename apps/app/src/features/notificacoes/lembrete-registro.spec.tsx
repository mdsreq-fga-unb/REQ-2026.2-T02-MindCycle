import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react-native';
import {
  FASES,
  type Checkin,
  type Ciclo,
  type NotificacaoComposta,
  type PreferenciasNotificacao,
} from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { textos } from '@/textos';

import { agendadorDoAparelho } from './agendador';
import { conteudoLembrete, idLembrete, useAgendarLembrete } from './lembrete-registro';
import { registroDoAparelho } from './registro';

jest.mock('expo-notifications', () => ({}));
jest.mock('@/api/endpoints', () => ({
  api: { preferenciasNotificacao: jest.fn(), checkinsDeHoje: jest.fn(), ciclo: jest.fn() },
}));
jest.mock('./agendador', () => ({
  agendadorDoAparelho: {
    permissao: jest.fn(),
    pedirPermissao: jest.fn(),
    agendar: jest.fn(),
    cancelar: jest.fn(),
    pendentes: jest.fn(),
    cancelarTodos: jest.fn(),
    aoEntregar: jest.fn(),
  },
}));
jest.mock('./registro', () => {
  const real = jest.requireActual<typeof import('./registro')>('./registro');
  return { ...real, registroDoAparelho: real.criarRegistroEmMemoria() };
});

const t = textos.notificacoes.lembrete;
const agendador = jest.mocked(agendadorDoAparelho);
const consultar = {
  preferencias: jest.mocked(api.preferenciasNotificacao),
  checkins: jest.mocked(api.checkinsDeHoje),
  ciclo: jest.mocked(api.ciclo),
};

// 30/11/2026, 9h no fuso do aparelho; um teste muda para depois do meio-dia.
const AGORA = new Date(2026, 10, 30, 9, 0);
let agora = AGORA;

// Início em 20/11, ciclo de 28 dias: 30/11 é o 11º dia, na fase folicular.
const CICLO: Ciclo = {
  inicios: [{ id: 'i1', data: '2026-11-20' }],
  perfil: { duracaoMedia: 28, irregular: false },
  situacao: { estimada: true, diaDoCiclo: 11, fase: 'folicular', duracao: 28 },
};

const CHECKIN: Checkin = {
  id: 'c1',
  dataLocal: '2026-11-30',
  criadoEm: '2026-11-30T11:00:00.000Z',
  atualizadoEm: '2026-11-30T11:00:00.000Z',
  disposicao: 2,
  semSintomas: true,
  sintomas: [],
  origem: 'registro',
};

function preferencias(ativas: boolean, detalhesDoCiclo: boolean): PreferenciasNotificacao {
  return { ativas, detalhesDoCiclo, atualizadoEm: 'x' };
}

function Agenda() {
  useAgendarLembrete(() => agora);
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
}

/** O corpo do último aviso agendado para um horário, ou undefined. */
function corpoAgendadoAs(hora: number) {
  const doHorario = agendador.agendar.mock.calls.filter(([, , id]) => id === idLembrete(hora));
  return (doHorario.at(-1)?.[0] as NotificacaoComposta | undefined)?.corpo;
}

/** O último aviso agendado para um horário do lembrete. */
async function agendadoAs(hora: number) {
  const doHorario = () => agendador.agendar.mock.calls.filter(([, , id]) => id === idLembrete(hora));
  await waitFor(() => expect(doHorario().length).toBeGreaterThan(0));
  const [notificacao, gatilho] = doHorario().at(-1)!;
  return { notificacao: notificacao as NotificacaoComposta, em: gatilho.em };
}

describe('conteudoLembrete (HU03, RNF01)', () => {
  it('o texto neutro não cita fase, sintomas nem disposição', () => {
    const { neutro } = conteudoLembrete(CICLO.situacao);
    const texto = `${neutro.titulo} ${neutro.corpo}`.toLowerCase();
    for (const proibida of ['fase', 'sintoma', 'disposição', 'ciclo', 'menstrua', ...FASES]) {
      expect(texto).not.toContain(proibida);
    }
    for (const nome of Object.values(textos.ciclo.fases.porFase)) {
      expect(texto).not.toContain(nome.nome.toLowerCase());
    }
  });

  it('com a fase estimada, oferece um texto com a fase, marcado como estimativa', () => {
    expect(conteudoLembrete(CICLO.situacao).comDetalhes?.corpo).toBe(t.comFase('folicular'));
    expect(t.comFase('lutea')).toContain('estimativa');
  });

  it('sem fase estimada, só existe o texto neutro', () => {
    expect(
      conteudoLembrete({ estimada: false, motivo: 'irregular', diaDoCiclo: 4 }).comDetalhes,
    ).toBeUndefined();
    expect(conteudoLembrete(null).comDetalhes).toBeUndefined();
  });
});

describe('useAgendarLembrete (HU03)', () => {
  // O ouvinte de entregas que o hook registrou, para simular um lembrete entregue.
  let entregar: (tipo: string | undefined) => void = () => {};

  beforeEach(() => {
    jest.clearAllMocks();
    agora = AGORA;
    agendador.aoEntregar.mockImplementation((ouvinte) => {
      entregar = ouvinte;
      return () => {};
    });
    agendador.permissao.mockResolvedValue('concedida');
    agendador.agendar.mockImplementation(async (_n, _g, id) => id);
    agendador.cancelar.mockResolvedValue();
    agendador.pendentes.mockResolvedValue([]);
    consultar.ciclo.mockResolvedValue(CICLO);
    consultar.checkins.mockResolvedValue({ vigente: null, registros: [] });
  });

  afterEach(async () => {
    await registroDoAparelho.limpar();
  });

  it('sem registro hoje, agenda um lembrete para as 12h e outro para as 20h de hoje', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    await abrirApp();
    expect((await agendadoAs(12)).em).toEqual(new Date(2026, 10, 30, 12, 0));
    expect((await agendadoAs(20)).em).toEqual(new Date(2026, 10, 30, 20, 0));
    expect(await registroDoAparelho.ler()).toHaveLength(2);
  });

  it('depois do meio-dia, o das 12h fica para amanhã e o das 20h segue hoje', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    agora = new Date(2026, 10, 30, 15, 0);
    await abrirApp();
    expect((await agendadoAs(12)).em).toEqual(new Date(2026, 11, 1, 12, 0));
    expect((await agendadoAs(20)).em).toEqual(new Date(2026, 10, 30, 20, 0));
  });

  it('com registro feito hoje, os de hoje não saem: os dois ficam para amanhã', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    consultar.checkins.mockResolvedValue({ vigente: CHECKIN, registros: [CHECKIN] });
    await abrirApp();
    expect((await agendadoAs(12)).em).toEqual(new Date(2026, 11, 1, 12, 0));
    expect((await agendadoAs(20)).em).toEqual(new Date(2026, 11, 1, 20, 0));
  });

  it('ao voltar no dia seguinte, um registro de ontem no cache não pula os lembretes de hoje', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    const ontem = { ...CHECKIN, id: 'c0', dataLocal: '2026-11-29' };
    consultar.checkins.mockResolvedValue({ vigente: ontem, registros: [ontem] });
    await abrirApp();
    expect((await agendadoAs(12)).em).toEqual(new Date(2026, 10, 30, 12, 0));
    expect((await agendadoAs(20)).em).toEqual(new Date(2026, 10, 30, 20, 0));
  });

  describe('lembrete atrasado pelo Android', () => {
    const MEIO_DIA = new Date(2026, 10, 30, 12, 0);
    let relogio: ReturnType<typeof jest.spyOn>;

    afterEach(() => relogio.mockRestore());

    beforeEach(async () => {
      // O lembrete das 12h ainda não saiu às 12h02. O controle (HU29) também
      // lê o relógio, para saber há quanto tempo o aviso venceu.
      agora = new Date(2026, 10, 30, 12, 2);
      relogio = jest.spyOn(Date, 'now').mockReturnValue(agora.getTime());
      await registroDoAparelho.guardar({
        id: idLembrete(12),
        conteudo: conteudoLembrete(null),
        em: MEIO_DIA.toISOString(),
      });
      agendador.pendentes.mockResolvedValue([idLembrete(12)]);
      consultar.preferencias.mockResolvedValue(preferencias(true, false));
    });

    it('sem registro no dia, fica de pé até sair', async () => {
      await abrirApp();
      await agendadoAs(20);
      expect(corpoAgendadoAs(12)).toBeUndefined();
      expect(agendador.cancelar).not.toHaveBeenCalledWith(idLembrete(12));
    });

    it('com registro no dia, é trocado pelo de amanhã: ninguém é lembrado do que já fez', async () => {
      consultar.checkins.mockResolvedValue({ vigente: CHECKIN, registros: [CHECKIN] });
      await abrirApp();
      expect((await agendadoAs(12)).em).toEqual(new Date(2026, 11, 1, 12, 0));
      expect(agendador.cancelar).toHaveBeenCalledWith(idLembrete(12));
    });

    it('quando sai com o app aberto, o horário ganha na hora o próximo disparo', async () => {
      await abrirApp();
      await agendadoAs(20);
      expect(corpoAgendadoAs(12)).toBeUndefined();

      // O sistema entregou o lembrete: ele some dos pendentes.
      agendador.pendentes.mockResolvedValue([]);
      await act(async () => entregar('lembrete'));

      expect((await agendadoAs(12)).em).toEqual(new Date(2026, 11, 1, 12, 0));
    });

    it('a entrega de outro tipo de aviso não mexe no lembrete', async () => {
      await abrirApp();
      await agendadoAs(20);
      const chamadas = agendador.agendar.mock.calls.length;
      await act(async () => entregar('resumo'));
      expect(agendador.agendar.mock.calls.length).toBe(chamadas);
    });
  });

  it('com as informações do ciclo desligadas, o aviso agendado é o neutro (RNF01)', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, false));
    await abrirApp();
    const { notificacao } = await agendadoAs(20);
    expect(notificacao.corpo).toBe(t.neutro);
    expect(notificacao.dados).toEqual({ tipo: 'lembrete' });
  });

  it('com as informações do ciclo ligadas, mostra a fase do dia do disparo', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(true, true));
    await abrirApp();
    // O ciclo pode chegar depois do primeiro agendamento: espera a versão com a fase.
    await waitFor(() => expect(corpoAgendadoAs(12)).toBe(t.comFase('folicular')));
  });

  it('com as notificações desligadas, não agenda nem busca registros e ciclo', async () => {
    consultar.preferencias.mockResolvedValue(preferencias(false, false));
    await abrirApp();
    await waitFor(() => expect(consultar.preferencias).toHaveBeenCalled());
    expect(agendador.agendar).not.toHaveBeenCalled();
    expect(consultar.checkins).not.toHaveBeenCalled();
    expect(consultar.ciclo).not.toHaveBeenCalled();
  });

  it('sem a permissão do aparelho, não agenda', async () => {
    agendador.permissao.mockResolvedValue('pode-pedir');
    consultar.preferencias.mockResolvedValue(preferencias(true, true));
    await abrirApp();
    await waitFor(() => expect(agendador.permissao).toHaveBeenCalled());
    expect(agendador.agendar).not.toHaveBeenCalled();
  });
});
