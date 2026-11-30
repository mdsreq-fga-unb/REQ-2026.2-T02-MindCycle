import { describe, expect, it } from 'vitest';
import {
  comporNotificacao,
  PREFERENCIAS_NOTIFICACAO_PADRAO,
  preferenciasNotificacaoSchema,
  type ConteudoNotificacao,
} from './notificacoes.js';

// Conteúdo fictício: os textos reais de HU03 e HU14 ainda não existem.
const conteudo: ConteudoNotificacao = {
  tipo: 'resumo',
  neutro: { titulo: 'Seu dia', corpo: 'Seu resumo está pronto.' },
  comDetalhes: { titulo: 'Seu dia', corpo: 'Fase lútea, cólica leve, disposição baixa.' },
};

describe('Composição das notificações (HU29, RNF01)', () => {
  it('os padrões vêm desligados', () => {
    expect(PREFERENCIAS_NOTIFICACAO_PADRAO).toEqual({ ativas: false, detalhesDoCiclo: false });
  });

  it('com as notificações desligadas, nada é composto', () => {
    expect(comporNotificacao(conteudo, { ativas: false, detalhesDoCiclo: true })).toBeNull();
    expect(comporNotificacao(conteudo, PREFERENCIAS_NOTIFICACAO_PADRAO)).toBeNull();
  });

  it('com os detalhes desligados, usa só o texto neutro', () => {
    const composta = comporNotificacao(conteudo, { ativas: true, detalhesDoCiclo: false });
    expect(composta).toEqual({
      titulo: 'Seu dia',
      corpo: 'Seu resumo está pronto.',
      dados: { tipo: 'resumo' },
    });
    expect(JSON.stringify(composta)).not.toMatch(/lútea|cólica|disposição/i);
  });

  it('com os detalhes ligados, usa o texto com detalhes', () => {
    const composta = comporNotificacao(conteudo, { ativas: true, detalhesDoCiclo: true });
    expect(composta?.corpo).toBe(conteudo.comDetalhes?.corpo);
  });

  it('sem texto com detalhes, cai no neutro mesmo com detalhes ligados', () => {
    const lembrete: ConteudoNotificacao = {
      tipo: 'lembrete',
      neutro: { titulo: 'Oi', corpo: 'Quando quiser, registre como está.' },
    };
    expect(comporNotificacao(lembrete, { ativas: true, detalhesDoCiclo: true })?.corpo).toBe(
      lembrete.neutro.corpo,
    );
  });

  it('o payload leva só o tipo, nunca dados do ciclo', () => {
    const composta = comporNotificacao(conteudo, { ativas: true, detalhesDoCiclo: true });
    expect(composta?.dados).toEqual({ tipo: 'resumo' });
  });

  it('o schema exige os dois campos booleanos', () => {
    expect(preferenciasNotificacaoSchema.safeParse({ ativas: true }).success).toBe(false);
    expect(
      preferenciasNotificacaoSchema.safeParse({ ativas: 'sim', detalhesDoCiclo: false }).success,
    ).toBe(false);
    expect(
      preferenciasNotificacaoSchema.safeParse({ ativas: true, detalhesDoCiclo: false }).success,
    ).toBe(true);
  });
});
