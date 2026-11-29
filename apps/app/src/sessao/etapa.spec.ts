import { describe, expect, it } from '@jest/globals';

import { etapaDaSessao } from './etapa';

const conta = (propostaVista: boolean, termosAceitos: boolean) => ({
  propostaVista,
  termosAceitos,
});

describe('Etapa da entrada no app (HU27, HU12, HU11)', () => {
  it('sem sessão, vai para a entrada', () => {
    expect(etapaDaSessao({ autenticada: false, travada: false })).toBe('entrada');
  });

  it('no primeiro uso, a proposta do sistema vem antes de tudo (HU27)', () => {
    expect(
      etapaDaSessao({ autenticada: true, conta: conta(false, false), travada: false }),
    ).toBe('proposta');
  });

  it('depois da proposta, seguem os termos (HU12)', () => {
    expect(
      etapaDaSessao({ autenticada: true, conta: conta(true, false), travada: false }),
    ).toBe('termos');
  });

  it('com a proposta vista e os termos aceitos, abre o app', () => {
    expect(
      etapaDaSessao({ autenticada: true, conta: conta(true, true), travada: false }),
    ).toBe('app');
  });

  it('nos usos seguintes, a proposta não volta (HU27)', () => {
    for (const termosAceitos of [false, true]) {
      for (const travada of [false, true]) {
        expect(
          etapaDaSessao({ autenticada: true, conta: conta(true, termosAceitos), travada }),
        ).not.toBe('proposta');
      }
    }
  });

  it('com PIN, a trava vem primeiro (HU11)', () => {
    expect(
      etapaDaSessao({ autenticada: true, conta: conta(true, true), travada: true }),
    ).toBe('pin');
  });
});
