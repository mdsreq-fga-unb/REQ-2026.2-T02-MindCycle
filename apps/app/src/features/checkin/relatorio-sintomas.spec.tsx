import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Share } from 'react-native';
import type { RelatorioSintomas } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { textos } from '@/textos';

import { RelatorioDeSintomas, relatorioEmTexto } from './relatorio-sintomas';

jest.mock('@/api/endpoints', () => ({ api: { relatorioSintomas: jest.fn() } }));

const t = textos.relatorioSintomas;
const nomes = textos.checkin.sintomas.nomes;
const pedirRelatorio = jest.mocked(api.relatorioSintomas);

const comSintomas: RelatorioSintomas = {
  de: '2026-09-02',
  ate: '2026-11-30',
  diasComRegistro: 4,
  diasSemSintomas: 1,
  sintomas: [
    {
      sintoma: 'colica',
      dias: 3,
      porIntensidade: { 1: 1, 2: 0, 3: 2 },
      primeiroDia: '2026-11-03',
      ultimoDia: '2026-11-05',
    },
    {
      sintoma: 'cansaco',
      dias: 1,
      porIntensidade: { 1: 0, 2: 1, 3: 0 },
      primeiroDia: '2026-11-04',
      ultimoDia: '2026-11-04',
    },
  ],
};
const vazio: RelatorioSintomas = {
  de: '2026-09-02',
  ate: '2026-11-30',
  diasComRegistro: 0,
  diasSemSintomas: 0,
  sintomas: [],
};

async function abrir() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity, retry: false } },
  });
  await render(
    <QueryClientProvider client={queryClient}>
      <RelatorioDeSintomas />
    </QueryClientProvider>,
  );
}

describe('relatorioEmTexto (HU35)', () => {
  it('monta o texto para levar à consulta, um sintoma por linha', () => {
    expect(relatorioEmTexto(comSintomas)).toBe(
      [
        t.cabecalho,
        t.periodo('02/09/2026', '30/11/2026'),
        t.resumo(4, 1),
        '',
        t.sintoma(nomes.colica, 3, [
          t.porIntensidade('leve', 1),
          t.porIntensidade('intensa', 2),
        ]),
        t.primeiroEUltimo('03/11/2026', '05/11/2026'),
        t.sintoma(nomes.cansaco, 1, [t.porIntensidade('moderada', 1)]),
        t.primeiroEUltimo('04/11/2026', '04/11/2026'),
        '',
        t.comoLer,
        t.naoEDiagnostico,
      ].join('\n'),
    );
  });

  it('conta "1 dia" no singular e pula as intensidades sem dias', () => {
    expect(t.sintoma(nomes.cansaco, 1, [t.porIntensidade('moderada', 1)])).toBe(
      'Cansaço: 1 dia (moderada em 1)',
    );
    expect(t.resumo(1, 0)).toBe('1 dia com registro.');
  });
});

describe('RelatorioDeSintomas (HU35)', () => {
  beforeEach(() => {
    pedirRelatorio.mockReset();
  });

  // Critério de aceite: cada sintoma registrado no período, com frequência e intensidade.
  it('mostra cada sintoma do período com a frequência e a intensidade', async () => {
    pedirRelatorio.mockResolvedValue(comSintomas);
    await abrir();

    expect(
      await screen.findByText(
        t.sintoma(nomes.colica, 3, [t.porIntensidade('leve', 1), t.porIntensidade('intensa', 2)]),
      ),
    ).toBeTruthy();
    expect(screen.getByText(t.sintoma(nomes.cansaco, 1, [t.porIntensidade('moderada', 1)]))).toBeTruthy();
    expect(screen.getByText(t.periodo('02/09/2026', '30/11/2026'))).toBeTruthy();
    expect(pedirRelatorio).toHaveBeenCalledWith(90);
  });

  it('pede o período escolhido', async () => {
    pedirRelatorio.mockResolvedValue(comSintomas);
    await abrir();
    await screen.findByText(t.resumo(4, 1));

    await fireEvent.press(screen.getByRole('checkbox', { name: t.opcaoPeriodo(30) }));

    expect(pedirRelatorio).toHaveBeenLastCalledWith(30);
  });

  it('compartilha o relatório em texto pelo menu do aparelho', async () => {
    pedirRelatorio.mockResolvedValue(comSintomas);
    const compartilhar = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: Share.sharedAction, activityType: undefined });
    await abrir();

    await fireEvent.press(await screen.findByRole('button', { name: t.compartilhar }));

    expect(compartilhar).toHaveBeenCalledWith({
      title: t.cabecalho,
      message: relatorioEmTexto(comSintomas),
    });
    compartilhar.mockRestore();
  });

  it('se o compartilhamento falha, avisa sem perder o relatório', async () => {
    pedirRelatorio.mockResolvedValue(comSintomas);
    const compartilhar = jest.spyOn(Share, 'share').mockRejectedValue(new Error('indisponível'));
    await abrir();

    await fireEvent.press(await screen.findByRole('button', { name: t.compartilhar }));

    expect(await screen.findByText(t.erroAoCompartilhar)).toBeTruthy();
    expect(screen.getByText(t.resumo(4, 1))).toBeTruthy();
    compartilhar.mockRestore();
  });

  it('sem registros no período, diz isso sem cobrança e não oferece o compartilhamento', async () => {
    pedirRelatorio.mockResolvedValue(vazio);
    await abrir();

    expect(await screen.findByText(t.vazio)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.compartilhar })).toBeNull();
  });

  it('com registros só "sem sintomas", diz isso e ainda deixa compartilhar', async () => {
    pedirRelatorio.mockResolvedValue({ ...vazio, diasComRegistro: 2, diasSemSintomas: 2 });
    await abrir();

    expect(await screen.findByText(t.semSintomasNoPeriodo)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.compartilhar })).toBeTruthy();
  });
});
