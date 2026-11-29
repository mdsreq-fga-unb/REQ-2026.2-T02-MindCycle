import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { ConteudoNotificacao, NotificacaoComposta } from '@mindcycle/shared';

import type { Agendador, EstadoPermissao } from './agendador';
import { criarControleNotificacoes } from './controle';

// Agendador falso: guarda na memória o que iria ao sistema do aparelho.
function agendadorFalso(permissao: EstadoPermissao = 'concedida') {
  const agendadas = new Map<string, NotificacaoComposta>();
  let proximo = 0;
  const agendador: Agendador & { agendadas: typeof agendadas; estado: EstadoPermissao } = {
    agendadas,
    estado: permissao,
    permissao: jest.fn(async () => agendador.estado),
    pedirPermissao: jest.fn(async () => agendador.estado),
    agendar: jest.fn(async (n: NotificacaoComposta) => {
      const id = `n${++proximo}`;
      agendadas.set(id, n);
      return id;
    }),
    cancelarTodos: jest.fn(async () => agendadas.clear()),
  };
  return agendador;
}

// Conteúdos fictícios: HU03 e HU14 ainda não existem.
const lembrete: ConteudoNotificacao = {
  tipo: 'lembrete',
  neutro: { titulo: 'MindCycle', corpo: 'Quando quiser, conte como está hoje.' },
  comDetalhes: { titulo: 'MindCycle', corpo: 'Fase folicular: conte como está hoje.' },
};
const resumo: ConteudoNotificacao = {
  tipo: 'resumo',
  neutro: { titulo: 'Seu dia', corpo: 'Seu plano de hoje está pronto.' },
  comDetalhes: { titulo: 'Seu dia', corpo: 'Fase lútea, cólica leve, disposição baixa.' },
};
const gatilho = { em: new Date('2026-12-01T12:00:00Z') };
const DADOS_DO_CICLO = /folicular|lútea|cólica|disposição/i;

describe('Controle de notificações (HU29)', () => {
  let agendador: ReturnType<typeof agendadorFalso>;
  let controle: ReturnType<typeof criarControleNotificacoes>;

  beforeEach(() => {
    agendador = agendadorFalso();
    controle = criarControleNotificacoes(agendador);
  });

  it('com as notificações desligadas, nenhum lembrete ou resumo é agendado', async () => {
    const preferencias = { ativas: false, detalhesDoCiclo: true };
    expect(await controle.agendar(lembrete, gatilho, preferencias)).toEqual({
      agendada: false,
      motivo: 'desativadas',
    });
    expect(await controle.agendar(resumo, gatilho, preferencias)).toMatchObject({
      agendada: false,
    });
    expect(agendador.agendar).not.toHaveBeenCalled();
  });

  it('com os detalhes desligados, nada do ciclo vai ao sistema (RNF01)', async () => {
    const preferencias = { ativas: true, detalhesDoCiclo: false };
    await controle.agendar(lembrete, gatilho, preferencias);
    await controle.agendar(resumo, gatilho, preferencias);
    expect(agendador.agendadas.size).toBe(2);
    for (const n of agendador.agendadas.values()) {
      expect(JSON.stringify(n)).not.toMatch(DADOS_DO_CICLO);
    }
  });

  it('com os detalhes ligados, o texto com detalhes aparece, mas o payload leva só o tipo', async () => {
    await controle.agendar(resumo, gatilho, { ativas: true, detalhesDoCiclo: true });
    const [n] = agendador.agendadas.values();
    expect(n.corpo).toBe(resumo.comDetalhes?.corpo);
    expect(n.dados).toEqual({ tipo: 'resumo' });
  });

  it.each(['negada', 'indeterminada'] as const)(
    'sem permissão (%s) não agenda, mas a preferência continua valendo',
    async (estado) => {
      agendador.estado = estado;
      expect(
        await controle.agendar(lembrete, gatilho, { ativas: true, detalhesDoCiclo: false }),
      ).toEqual({ agendada: false, motivo: 'sem-permissao' });
      expect(agendador.agendar).not.toHaveBeenCalled();
      // Liberada a permissão, o próximo agendamento já sai.
      agendador.estado = 'concedida';
      expect(
        await controle.agendar(lembrete, gatilho, { ativas: true, detalhesDoCiclo: false }),
      ).toMatchObject({ agendada: true });
    },
  );

  it('sincronizar com as notificações desligadas cancela tudo neste aparelho', async () => {
    await controle.agendar(lembrete, gatilho, { ativas: true, detalhesDoCiclo: false });
    await controle.agendar(resumo, gatilho, { ativas: true, detalhesDoCiclo: false });
    await controle.aplicar({ ativas: false, detalhesDoCiclo: false });
    expect(agendador.agendadas.size).toBe(0);
  });

  it('religar não restaura os avisos antigos, só permite novos', async () => {
    await controle.agendar(lembrete, gatilho, { ativas: true, detalhesDoCiclo: false });
    await controle.aplicar({ ativas: false, detalhesDoCiclo: false });
    await controle.aplicar({ ativas: true, detalhesDoCiclo: false });
    expect(agendador.agendadas.size).toBe(0);
    expect(agendador.cancelarTodos).toHaveBeenCalledTimes(1);

    await controle.agendar(resumo, gatilho, { ativas: true, detalhesDoCiclo: false });
    expect(agendador.agendadas.size).toBe(1);
  });

  it('ao sair da conta, nenhum agendamento fica no aparelho (RNF03)', async () => {
    await controle.agendar(lembrete, gatilho, { ativas: true, detalhesDoCiclo: true });
    await controle.limpar();
    expect(agendador.agendadas.size).toBe(0);
  });
});
