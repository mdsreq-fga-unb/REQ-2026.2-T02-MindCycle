import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import {
  CodigoErro,
  favoritasDaLista,
  type AtividadesFavoritas,
  type PraticaAcolhimento,
  type SugestoesDoDia,
} from '@mindcycle/shared';

import { ErroApi } from '@/api/cliente';
import { api } from '@/api/endpoints';
import Acolhimento from '@/app/(app)/(abas)/acolhimento';
import { textos } from '@/textos';

jest.mock('@/api/endpoints', () => ({
  api: {
    sugestoesAcolhimento: jest.fn(),
    favoritasAcolhimento: jest.fn(),
    marcarFavorita: jest.fn(),
    desmarcarFavorita: jest.fn(),
  },
}));

const t = textos.acolhimento.favoritas;
const nomes = textos.acolhimento.sugestoes.nomes;
const mocks = jest.mocked(api);

const doDia: SugestoesDoDia = {
  dataLocal: '2026-11-28',
  sugestoes: [
    { id: 'respiracao_lenta', duracaoMinutos: 3 },
    { id: 'beber_agua', duracaoMinutos: 1 },
  ],
};

const lista = (...ids: PraticaAcolhimento[]): AtividadesFavoritas => ({
  favoritas: favoritasDaLista(ids),
});

// gcTime infinito: sem ele, cada consulta e mutação agenda uma limpeza de 5
// minutos e o Jest não encerra.
const novoCliente = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });

function naAba(): ReactElement {
  return (
    <QueryClientProvider client={novoCliente()}>
      <Acolhimento />
    </QueryClientProvider>
  );
}

/** A seção "Suas favoritas", para não confundir com os cartões das sugestões. */
async function secaoFavoritas() {
  return within(await screen.findByTestId('secao-favoritas'));
}

// Rede de segurança do DoD 5, a mesma da HU22; a revisão humana continua valendo.
const LINGUAGEM_DE_COBRANCA_OU_CULPA =
  /\b(deve(r(ia)?)?|obrigad[ao]|obrigação|culpa(d[ao])?|falhou|falha|atrasad[ao]|atras[oa]|rendimento|desempenho|metas?|tem que)\b|\b(cobran|produtiv)/i;

describe('Atividades de acolhimento favoritas (HU33)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocks.sugestoesAcolhimento.mockResolvedValue(doDia);
    mocks.favoritasAcolhimento.mockResolvedValue(lista());
  });

  it('mostra as favoritas guardadas na conta, mesmo as que não são sugestão de hoje', async () => {
    mocks.favoritasAcolhimento.mockResolvedValue(lista('caminhada_curta'));
    await render(naAba());

    const secao = await secaoFavoritas();
    expect(await secao.findByText(nomes.caminhada_curta)).toBeTruthy();
    expect(secao.getByText(textos.acolhimento.sugestoes.comoFazer.caminhada_curta)).toBeTruthy();
  });

  it('sem favorita, convida a guardar uma, sem cobrar', async () => {
    await render(naAba());

    expect(await screen.findByText(t.vazio)).toBeTruthy();
  });

  // O critério de aceite: a prática só vira favorita quando fica marcada, e a
  // marcação aparece para ela.
  it('marcar uma sugestão grava a favorita e a mostra marcada e na seção', async () => {
    mocks.marcarFavorita.mockResolvedValue(lista('beber_agua'));
    await render(naAba());

    const opcao = await screen.findByRole('checkbox', { name: t.rotuloAcessivel(nomes.beber_agua) });
    expect(opcao.props.accessibilityState).toMatchObject({ checked: false });
    await fireEvent.press(opcao);

    expect(mocks.marcarFavorita).toHaveBeenCalledWith('beber_agua');
    const secao = await secaoFavoritas();
    expect(await secao.findByText(nomes.beber_agua)).toBeTruthy();
    const marcadas = screen.getAllByRole('checkbox', {
      name: t.rotuloAcessivel(nomes.beber_agua),
    });
    for (const marcada of marcadas) {
      expect(marcada.props.accessibilityState).toMatchObject({ checked: true });
    }
    // O estado não fica só na cor: o texto da opção muda.
    expect(screen.getAllByText(t.guardada).length).toBeGreaterThan(0);
  });

  it('desmarcar tira a prática das favoritas', async () => {
    mocks.favoritasAcolhimento.mockResolvedValue(lista('beber_agua'));
    mocks.desmarcarFavorita.mockResolvedValue(lista());
    await render(naAba());
    const secao = await secaoFavoritas();
    await secao.findByText(nomes.beber_agua);

    await fireEvent.press(
      secao.getByRole('checkbox', { name: t.rotuloAcessivel(nomes.beber_agua) }),
    );

    expect(mocks.desmarcarFavorita).toHaveBeenCalledWith('beber_agua');
    expect(await screen.findByText(t.vazio)).toBeTruthy();
  });

  it('se não grava, desfaz a marcação e diz o motivo', async () => {
    mocks.marcarFavorita.mockRejectedValue(
      new ErroApi(403, CodigoErro.ConsentimentoPendente),
    );
    await render(naAba());

    await fireEvent.press(
      await screen.findByRole('checkbox', { name: t.rotuloAcessivel(nomes.beber_agua) }),
    );

    expect(
      await screen.findByText(textos.erros[CodigoErro.ConsentimentoPendente]),
    ).toBeTruthy();
    expect(
      screen.getByRole('checkbox', { name: t.rotuloAcessivel(nomes.beber_agua) }).props
        .accessibilityState,
    ).toMatchObject({ checked: false });
    expect(screen.getByText(t.vazio)).toBeTruthy();
  });

  it('não usa linguagem de cobrança ou culpa nos textos das favoritas', () => {
    const exibidos = [
      t.titulo,
      t.vazio,
      t.guardar,
      t.guardada,
      t.carregando,
      t.rotuloAcessivel('Respiração lenta'),
      textos.acolhimento.sugestoes.rodape,
    ];
    for (const texto of exibidos) {
      expect(texto).not.toMatch(LINGUAGEM_DE_COBRANCA_OU_CULPA);
    }
  });
});
