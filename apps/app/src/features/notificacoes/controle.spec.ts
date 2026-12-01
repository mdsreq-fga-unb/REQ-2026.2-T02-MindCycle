import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { ConteudoNotificacao, NotificacaoComposta } from '@mindcycle/shared';

import type { Agendador, EstadoPermissao, Gatilho } from './agendador';
import { ATRASO_TOLERADO_MS, criarControleNotificacoes } from './controle';
import { criarRegistroEmMemoria, type RegistroNotificacoes } from './registro';

// Agendador falso: guarda na memória o que iria ao sistema do aparelho, pelo id.
function agendadorFalso(permissao: EstadoPermissao = 'concedida') {
  const agendadas = new Map<string, { notificacao: NotificacaoComposta; em: Date }>();
  const agendador: Agendador & { agendadas: typeof agendadas; estado: EstadoPermissao } = {
    agendadas,
    estado: permissao,
    permissao: jest.fn(async () => agendador.estado),
    pedirPermissao: jest.fn(async () => agendador.estado),
    agendar: jest.fn(async (notificacao: NotificacaoComposta, gatilho: Gatilho, id: string) => {
      agendadas.set(id, { notificacao, em: gatilho.em });
      return id;
    }),
    cancelar: jest.fn(async (id: string) => {
      agendadas.delete(id);
    }),
    pendentes: jest.fn(async () => [...agendadas.keys()]),
    cancelarTodos: jest.fn(async () => agendadas.clear()),
    aoEntregar: jest.fn(() => () => {}),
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
const AGORA = new Date('2026-12-01T09:00:00Z').getTime();
const gatilho = { em: new Date('2026-12-01T12:00:00Z') };
const DADOS_DO_CICLO = /folicular|lútea|cólica|disposição/i;

describe('Controle de notificações (HU29)', () => {
  let agendador: ReturnType<typeof agendadorFalso>;
  let registro: RegistroNotificacoes;
  let controle: ReturnType<typeof criarControleNotificacoes>;
  let agora: number;

  beforeEach(() => {
    agendador = agendadorFalso();
    registro = criarRegistroEmMemoria();
    agora = AGORA;
    controle = criarControleNotificacoes(agendador, registro, () => agora);
  });

  const textos = () => [...agendador.agendadas.values()].map((a) => a.notificacao.corpo);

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
    for (const { notificacao } of agendador.agendadas.values()) {
      expect(JSON.stringify(notificacao)).not.toMatch(DADOS_DO_CICLO);
    }
  });

  it('com os detalhes ligados, o texto com detalhes aparece, mas o payload leva só o tipo', async () => {
    await controle.agendar(resumo, gatilho, { ativas: true, detalhesDoCiclo: true });
    const [{ notificacao: n }] = agendador.agendadas.values();
    expect(n.corpo).toBe(resumo.comDetalhes?.corpo);
    expect(n.dados).toEqual({ tipo: 'resumo' });
  });

  it.each(['bloqueada', 'pode-pedir'] as const)(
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
  describe('avisos já agendados quando a preferência muda (RNF01)', () => {
    it('desligar as informações do ciclo reescreve os pendentes com o texto neutro', async () => {
      const ligadas = { ativas: true, detalhesDoCiclo: true };
      await controle.agendar(lembrete, gatilho, ligadas);
      await controle.agendar(resumo, gatilho, ligadas);
      expect(textos().join(' ')).toMatch(DADOS_DO_CICLO);

      await controle.aplicar({ ativas: true, detalhesDoCiclo: false });

      expect(textos()).toEqual([lembrete.neutro.corpo, resumo.neutro.corpo]);
      // Mesmo horário e mesmo id: só o texto mudou.
      expect(agendador.agendadas.get('lembrete')?.em).toEqual(gatilho.em);
    });

    it('religar as informações do ciclo volta o texto com detalhes', async () => {
      await controle.agendar(resumo, gatilho, { ativas: true, detalhesDoCiclo: false });
      await controle.aplicar({ ativas: true, detalhesDoCiclo: true });
      expect(textos()).toEqual([resumo.comDetalhes?.corpo]);
    });

    it('agendar de novo o mesmo tipo substitui o anterior, sem duplicar', async () => {
      const prefs = { ativas: true, detalhesDoCiclo: false };
      await controle.agendar(resumo, gatilho, prefs);
      const depois = { em: new Date('2026-12-02T12:00:00Z') };
      await controle.agendar(resumo, depois, prefs);
      expect(agendador.agendadas.size).toBe(1);
      expect(agendador.agendadas.get('resumo')?.em).toEqual(depois.em);
      expect(await registro.ler()).toHaveLength(1);
    });

    it('com ids próprios, dois avisos do mesmo tipo convivem e ambos perdem o ciclo (HU03)', async () => {
      const prefs = { ativas: true, detalhesDoCiclo: true };
      const noite = { em: new Date('2026-12-01T23:00:00Z') };
      await controle.agendar(lembrete, gatilho, prefs, 'lembrete-12h');
      await controle.agendar(lembrete, noite, prefs, 'lembrete-20h');
      expect([...agendador.agendadas.keys()].sort()).toEqual(['lembrete-12h', 'lembrete-20h']);
      expect(await registro.ler()).toHaveLength(2);

      await controle.aplicar({ ativas: true, detalhesDoCiclo: false });

      expect(agendador.agendadas.size).toBe(2);
      expect(agendador.agendadas.get('lembrete-20h')?.em).toEqual(noite.em);
      for (const texto of textos()) {
        expect(texto).not.toMatch(DADOS_DO_CICLO);
      }
    });

    it('um registro antigo, sem id, segue reescrito pelo tipo', async () => {
      await registro.guardar({ conteudo: lembrete, em: gatilho.em.toISOString() });
      await agendador.agendar(
        { titulo: 'MindCycle', corpo: 'Fase folicular: conte como está hoje.', dados: { tipo: 'lembrete' } },
        gatilho,
        'lembrete',
      );

      await controle.aplicar({ ativas: true, detalhesDoCiclo: false });

      expect(agendador.agendadas.get('lembrete')?.notificacao.corpo).toBe(lembrete.neutro.corpo);
    });

    it('avisos que já dispararam saem do registro e não são reagendados', async () => {
      await controle.agendar(lembrete, gatilho, { ativas: true, detalhesDoCiclo: true });
      // O sistema disparou o aviso: ele some dos pendentes.
      agendador.agendadas.clear();
      agora = gatilho.em.getTime() + 1;

      await controle.aplicar({ ativas: true, detalhesDoCiclo: false });

      expect(agendador.agendar).toHaveBeenCalledTimes(1);
      expect(await registro.ler()).toEqual([]);
    });

    it('um aviso vencido que o sistema atrasou não é trocado pelo de amanhã', async () => {
      const prefs = { ativas: true, detalhesDoCiclo: false };
      await controle.agendar(lembrete, gatilho, prefs, 'lembrete-12h');
      // O Android atrasou o alarme inexato; a usuária volta ao app às 12h01.
      agora = gatilho.em.getTime() + 60 * 1000;
      const amanha = { em: new Date('2026-12-02T12:00:00Z') };

      const resultado = await controle.agendar(lembrete, amanha, prefs, 'lembrete-12h');

      expect(resultado).toEqual({ agendada: false, motivo: 'aguardando-entrega' });
      expect(agendador.agendadas.get('lembrete-12h')?.em).toEqual(gatilho.em);
    });

    it('quem chama pode pedir para substituir o atrasado (HU03: o dia já tem registro)', async () => {
      const prefs = { ativas: true, detalhesDoCiclo: false };
      await controle.agendar(lembrete, gatilho, prefs, 'lembrete-12h');
      agora = gatilho.em.getTime() + 60 * 1000;
      const amanha = { em: new Date('2026-12-02T12:00:00Z') };

      const resultado = await controle.agendar(lembrete, amanha, prefs, 'lembrete-12h', {
        substituirAtrasado: true,
      });

      expect(resultado).toEqual({ agendada: true, id: 'lembrete-12h' });
      expect(agendador.agendadas.get('lembrete-12h')?.em).toEqual(amanha.em);
    });

    it('entregue, ou vencido há mais que a tolerância, o aviso dá lugar ao próximo', async () => {
      const prefs = { ativas: true, detalhesDoCiclo: false };
      const amanha = { em: new Date('2026-12-02T12:00:00Z') };
      await controle.agendar(lembrete, gatilho, prefs, 'lembrete-12h');
      agora = gatilho.em.getTime() + ATRASO_TOLERADO_MS + 1;
      await controle.agendar(lembrete, amanha, prefs, 'lembrete-12h');
      expect(agendador.agendadas.get('lembrete-12h')?.em).toEqual(amanha.em);

      // Entregue: some dos pendentes do sistema.
      agora = amanha.em.getTime() + 1;
      agendador.agendadas.clear();
      const depois = { em: new Date('2026-12-03T12:00:00Z') };
      expect(await controle.agendar(lembrete, depois, prefs, 'lembrete-12h')).toEqual({
        agendada: true,
        id: 'lembrete-12h',
      });
    });

    it('vencido e ainda pendente com o ciclo no texto: desligar os detalhes o cancela (RNF01)', async () => {
      await controle.agendar(lembrete, gatilho, { ativas: true, detalhesDoCiclo: true });
      agora = gatilho.em.getTime() + 60 * 1000;

      await controle.aplicar({ ativas: true, detalhesDoCiclo: false });

      expect(agendador.agendadas.size).toBe(0);
      expect(await registro.ler()).toEqual([]);
    });

    it('se não der para reagendar, cancela: melhor sem aviso que com o ciclo à vista', async () => {
      await controle.agendar(lembrete, gatilho, { ativas: true, detalhesDoCiclo: true });
      jest.mocked(agendador.agendar).mockRejectedValueOnce(new Error('módulo nativo'));

      await controle.aplicar({ ativas: true, detalhesDoCiclo: false });

      expect(agendador.agendadas.size).toBe(0);
      expect(await registro.ler()).toEqual([]);
    });

    it('desligar as notificações e sair da conta também esvaziam o registro', async () => {
      const prefs = { ativas: true, detalhesDoCiclo: true };
      await controle.agendar(lembrete, gatilho, prefs);
      await controle.aplicar({ ativas: false, detalhesDoCiclo: true });
      expect(await registro.ler()).toEqual([]);

      await controle.agendar(resumo, gatilho, prefs);
      await controle.limpar();
      expect(await registro.ler()).toEqual([]);
    });

    it('operações simultâneas não deixam um aviso com o texto antigo', async () => {
      await controle.agendar(resumo, gatilho, { ativas: true, detalhesDoCiclo: true });
      await Promise.all([
        controle.aplicar({ ativas: true, detalhesDoCiclo: false }),
        controle.aplicar({ ativas: true, detalhesDoCiclo: false }),
      ]);
      expect(textos()).toEqual([resumo.neutro.corpo]);
    });
  });
});
