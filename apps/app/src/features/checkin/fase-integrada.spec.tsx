import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as ReactNative from 'react-native';
import {
  FASES,
  SINTOMAS,
  type Checkin,
  type CheckinsDoDia,
  type Ciclo,
  type Fase,
} from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { textos } from '@/textos';
import { coresIntensidade } from '@/ui/tema';
import { CartaoCheckin } from './cartao-checkin';

jest.mock('@/api/endpoints', () => ({
  api: { checkinsDeHoje: jest.fn(), registrarCheckin: jest.fn(), ciclo: jest.fn() },
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/sessao/sessao', () => ({
  useSessao: () => ({ conta: { fuso: 'America/Sao_Paulo' } }),
}));

const t = textos.faseDoRegistro;
const nomes = textos.checkin.sintomas.nomes;
const registro: Checkin = {
  id: 'registro',
  dataLocal: '2026-12-01',
  criadoEm: '2026-12-01T12:00:00Z',
  atualizadoEm: '2026-12-01T12:00:00Z',
  disposicao: 2,
  semSintomas: false,
  sintomas: [{ sintoma: 'colica', intensidade: 1 }],
  origem: 'registro',
};
const ciclo = (fase: Fase): Ciclo => ({
  inicios: [],
  perfil: null,
  situacao: { estimada: true, fase, diaDoCiclo: 10, duracao: 28 },
});

describe('Registro e fase: uma estimativa pelas datas, sem pontuação por sintomas', () => {
  let cliente: QueryClient;
  let fetch: jest.Spied<typeof globalThis.fetch>;
  beforeEach(() => {
    jest.clearAllMocks();
    cliente = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: Infinity },
      },
    });
    fetch = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Sem rede'));
    jest
      .mocked(api.checkinsDeHoje)
      .mockResolvedValue({ vigente: registro, registros: [registro] });
    jest
      .mocked(api.registrarCheckin)
      .mockImplementation(async (dados) => ({ ...registro, ...dados }));
    jest.mocked(api.ciclo).mockResolvedValue(ciclo('folicular'));
  });
  afterEach(() => {
    cliente.clear();
    fetch.mockRestore();
  });
  const abrir = () =>
    render(
      <QueryClientProvider client={cliente}>
        <CartaoCheckin />
      </QueryClientProvider>,
    );
  const mostrar = (atual: Checkin) =>
    jest.mocked(api.checkinsDeHoje).mockResolvedValue({ vigente: atual, registros: [atual] });

  it('mostra fase, origem, dia, disposição e intensidade sem duplicar o resumo', async () => {
    await abrir();
    expect(await screen.findByText('Folicular')).toBeTruthy();
    expect(screen.getByRole('header', { name: t.tituloCartao })).toBeTruthy();
    expect(screen.getByRole('header', { name: t.registro })).toBeTruthy();
    expect(screen.getByText(t.origem)).toBeTruthy();
    expect(screen.getByRole('header', { name: t.titulo })).toBeTruthy();
    expect(screen.getByRole('header', { name: t.associacao('Menstrual') })).toBeTruthy();
    expect(screen.getByText(t.diaDoCiclo(10))).toBeTruthy();
    expect(screen.getAllByText(nomes.colica)).toHaveLength(1);
    expect(screen.getByText('leve')).toBeTruthy();
    expect(screen.getByText('Média')).toBeTruthy();
    expect(screen.getByText(t.contexto)).toBeTruthy();
    expect(screen.queryByText('Fase estimada pelos sintomas')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('separa folicular pelas datas da associação menstrual de cólica, costas e pernas', async () => {
    mostrar({
      ...registro,
      sintomas: [
        { sintoma: 'colica', intensidade: 2 },
        { sintoma: 'dor_nas_costas', intensidade: 1 },
        { sintoma: 'dor_nas_pernas', intensidade: 3 },
      ],
    });
    await abrir();
    expect(await screen.findByText('Folicular')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Fase estimada pela data' })).toBeTruthy();
    expect(screen.getByRole('header', { name: t.associacao('Menstrual') })).toBeTruthy();
    expect(
      screen.getByText(
        t.sintomasAssociados([nomes.colica, nomes.dor_nas_costas, nomes.dor_nas_pernas]),
      ),
    ).toBeTruthy();
    expect(screen.queryByText('Menstrual')).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('mostra associações compartilhadas sem escolher outra fase', async () => {
    mostrar({
      ...registro,
      sintomas: [{ sintoma: 'sensibilidade_nos_seios', intensidade: 3 }],
    });
    await abrir();
    expect(await screen.findByText('Folicular')).toBeTruthy();
    expect(screen.getByRole('header', { name: t.associacao('Ovulatória') })).toBeTruthy();
    expect(screen.getByRole('header', { name: t.associacao('Lútea') })).toBeTruthy();
    expect(screen.queryByText('Ovulatória')).toBeNull();
    expect(screen.queryByText('Lútea')).toBeNull();
  });

  it('atualizar os sintomas atualiza as associações sem trocar a fase pelas datas', async () => {
    cliente.setQueryData(['ciclo'], ciclo('folicular'));
    await abrir();
    await screen.findByRole('header', { name: t.associacao('Menstrual') });
    const atual: Checkin = {
      ...registro,
      sintomas: [{ sintoma: 'sensibilidade_nos_seios', intensidade: 1 }],
    };
    await act(async () =>
      cliente.setQueryData(['checkins', 'hoje'], { vigente: atual, registros: [atual] }),
    );
    expect(
      await screen.findByRole('header', { name: t.associacao('Ovulatória') }),
    ).toBeTruthy();
    expect(screen.queryByRole('header', { name: t.associacao('Menstrual') })).toBeNull();
    expect(screen.getByText('Folicular')).toBeTruthy();
  });

  it.each(
    FASES.flatMap((fase) => ([1, 2, 3] as const).map((disposicao) => ({ fase, disposicao }))),
  )(
    'mantém $fase com cólica, costas e pernas, mesmo com disposição $disposicao',
    async ({ fase, disposicao }) => {
      mostrar({
        ...registro,
        disposicao,
        sintomas: [
          { sintoma: 'colica', intensidade: 3 },
          { sintoma: 'dor_nas_costas', intensidade: 2 },
          { sintoma: 'dor_nas_pernas', intensidade: 1 },
        ],
      });
      jest.mocked(api.ciclo).mockResolvedValue(ciclo(fase));
      await abrir();
      expect(await screen.findByText(textos.ciclo.fases.porFase[fase].nome)).toBeTruthy();
      expect(screen.getByText(t.origem)).toBeTruthy();
      expect(screen.getByText(nomes.dor_nas_pernas)).toBeTruthy();
      expect(screen.getByText('intensa')).toBeTruthy();
      expect(screen.getByText('moderada')).toBeTruthy();
      expect(screen.getByText('leve')).toBeTruthy();
    },
  );

  it('trocar qualquer sintoma ou intensidade não sobrescreve a fase folicular', async () => {
    cliente.setQueryData(['ciclo'], ciclo('folicular'));
    await abrir();
    await screen.findByText('Folicular');
    for (const sintoma of SINTOMAS)
      for (const intensidade of [1, 2, 3] as const) {
        const atual = {
          ...registro,
          disposicao: intensidade,
          sintomas: [{ sintoma, intensidade }],
        };
        await act(async () =>
          cliente.setQueryData<CheckinsDoDia>(['checkins', 'hoje'], {
            vigente: atual,
            registros: [atual],
          }),
        );
        await waitFor(() => {
          expect(screen.getByText('Folicular')).toBeTruthy();
          expect(screen.getByText(nomes[sintoma])).toBeTruthy();
          expect(
            screen.getByText(textos.checkin.sintomas.intensidades[intensidade]),
          ).toBeTruthy();
          expect(screen.getByText(textos.checkin.disposicao.niveis[intensidade])).toBeTruthy();
        });
      }
    expect(api.ciclo).not.toHaveBeenCalled();
  });

  it('acompanha uma correção das datas pelo cache compartilhado com a HU05', async () => {
    cliente.setQueryData(['ciclo'], ciclo('folicular'));
    await abrir();
    await screen.findByText('Folicular');
    await act(async () => cliente.setQueryData(['ciclo'], ciclo('ovulatoria')));
    expect(await screen.findByText('Ovulatória')).toBeTruthy();
    expect(screen.queryByText('Folicular')).toBeNull();
    expect(api.ciclo).not.toHaveBeenCalled();
  });

  it('reutiliza as datas em cache sem outra requisição ou POST de estimativa', async () => {
    cliente.setQueryData(['ciclo'], ciclo('lutea'));
    jest.mocked(api.ciclo).mockRejectedValue(new Error('Sem rede'));
    await abrir();
    expect(await screen.findByText('Lútea')).toBeTruthy();
    expect(api.ciclo).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each([
    'sem_inicio',
    'sem_duracao',
    'irregular',
    'fora_do_modelo',
    'alem_da_duracao',
  ] as const)(
    'não inventa fase por sintomas quando o calendário informa %s',
    async (motivo) => {
      jest.mocked(api.ciclo).mockResolvedValue({
        inicios: [],
        perfil: null,
        situacao: { estimada: false, motivo, diaDoCiclo: null },
      });
      await abrir();
      expect(await screen.findByText(textos.ciclo.situacao.motivos[motivo])).toBeTruthy();
      expect(screen.getByText(t.semEstimativa)).toBeTruthy();
      expect(screen.getByText(nomes.colica)).toBeTruthy();
      expect(screen.getByRole('header', { name: t.associacao('Menstrual') })).toBeTruthy();
      for (const fase of FASES)
        expect(screen.queryByText(textos.ciclo.fases.porFase[fase].nome)).toBeNull();
    },
  );

  it('sem sintomas e disposição alta não presumem ovulação', async () => {
    mostrar({ ...registro, disposicao: 3, semSintomas: true, sintomas: [] });
    jest.mocked(api.ciclo).mockResolvedValue(ciclo('menstrual'));
    await abrir();
    expect(await screen.findByText('Menstrual')).toBeTruthy();
    expect(screen.getByText(t.semSintomas)).toBeTruthy();
    expect(screen.queryByRole('header', { name: t.associacao('Menstrual') })).toBeNull();
    expect(screen.queryByText('Ovulatória')).toBeNull();
    expect(screen.queryByText('Nenhum sintoma selecionado.')).toBeNull();
  });

  it('mostra carregamento sem esconder o registro ou atribuir fase provisória', async () => {
    jest.mocked(api.ciclo).mockImplementation(() => new Promise(() => {}));
    await abrir();
    expect(await screen.findByText(t.carregando)).toBeTruthy();
    expect(screen.getByText(nomes.colica)).toBeTruthy();
    expect(screen.queryByText('Menstrual')).toBeNull();
  });

  it('mantém o registro após erro de rede e permite tentar as datas novamente', async () => {
    jest
      .mocked(api.ciclo)
      .mockRejectedValueOnce(new Error('Sem rede'))
      .mockResolvedValue(ciclo('folicular'));
    await abrir();
    expect(await screen.findByText(t.erro)).toBeTruthy();
    expect(screen.getByText(nomes.colica)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: textos.conexao.tentarDeNovo }));
    expect(await screen.findByText('Folicular')).toBeTruthy();
  });

  it('mantém a informação textual acessível e esconde os marcadores decorativos', async () => {
    await abrir();
    await screen.findByText('Folicular');
    const faixa = screen.getByTestId('faixa-fases-registro', { includeHiddenElements: true });
    expect(faixa.props.accessibilityElementsHidden).toBe(true);
    expect(faixa.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(screen.getAllByText('Folicular')).toHaveLength(1);
    expect(screen.getByText('leve')).toBeTruthy();
  });

  it.each([
    { width: 320, fontScale: 1 },
    { width: 390, fontScale: 2 },
  ])(
    'empilha rótulos e intensidades em largura $width e fonte $fontScale',
    async ({ width, fontScale }) => {
      const dimensoes = jest
        .spyOn(ReactNative, 'useWindowDimensions')
        .mockReturnValue({ width, height: 800, fontScale, scale: 1 });
      try {
        mostrar({
          ...registro,
          sintomas: [{ sintoma: 'dificuldade_de_concentracao', intensidade: 3 }],
        });
        await abrir();
        await screen.findByText('Folicular');
        expect(screen.getByText(nomes.dificuldade_de_concentracao)).toBeTruthy();
        expect(screen.getByText('intensa')).toBeTruthy();
        expect(screen.getByTestId('sintoma-registro')).toHaveStyle({
          flexDirection: 'column',
        });
      } finally {
        dimensoes.mockRestore();
      }
    },
  );

  it('salvar o registro mostra o painel sem outra requisição de estimativa', async () => {
    jest.mocked(api.checkinsDeHoje).mockResolvedValue({ vigente: null, registros: [] });
    await abrir();
    await fireEvent.press(
      await screen.findByRole('radio', { name: textos.checkin.disposicao.niveis[2] }),
    );
    await fireEvent.press(screen.getByRole('checkbox', { name: nomes.colica }));
    await fireEvent.press(screen.getByRole('button', { name: textos.checkin.registrar }));
    expect(await screen.findByText('Folicular')).toBeTruthy();
    expect(screen.getByText(nomes.colica)).toBeTruthy();
    expect(api.registrarCheckin).toHaveBeenCalledWith({
      disposicao: 2,
      semSintomas: false,
      sintomas: [{ sintoma: 'colica', intensidade: 1 }],
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('preserva o registro de dor nas pernas moderada com disposição alta', async () => {
    jest.mocked(api.checkinsDeHoje).mockResolvedValue({ vigente: null, registros: [] });
    cliente.setQueryData(['ciclo'], ciclo('folicular'));
    await abrir();
    const alta = await screen.findByRole('radio', {
      name: textos.checkin.disposicao.niveis[3],
    });
    await fireEvent.press(alta);
    expect(alta).toHaveStyle({ backgroundColor: coresIntensidade[3].fundo });
    await fireEvent.press(screen.getByRole('checkbox', { name: nomes.dor_nas_pernas }));
    await fireEvent.press(
      screen.getByRole('checkbox', {
        name: nomes.dor_nas_pernas + ', ' + textos.checkin.sintomas.intensidades[1],
      }),
    );
    await fireEvent.press(screen.getByRole('button', { name: textos.checkin.registrar }));
    expect(await screen.findByText('Folicular')).toBeTruthy();
    expect(screen.getByText('moderada')).toBeTruthy();
    expect(api.registrarCheckin).toHaveBeenCalledWith({
      disposicao: 3,
      semSintomas: false,
      sintomas: [{ sintoma: 'dor_nas_pernas', intensidade: 2 }],
    });
  });

  it('preserva sem sintomas e o ciclo de intensidades no formulário', async () => {
    jest.mocked(api.checkinsDeHoje).mockResolvedValue({ vigente: null, registros: [] });
    await abrir();
    await fireEvent.press(
      await screen.findByRole('radio', { name: textos.checkin.disposicao.niveis[1] }),
    );
    await fireEvent.press(screen.getByRole('checkbox', { name: nomes.dor_nas_pernas }));
    await fireEvent.press(
      screen.getByRole('checkbox', { name: textos.checkin.sintomas.semSintomas }),
    );
    expect(
      screen.getByRole('checkbox', { name: nomes.dor_nas_pernas }).props.accessibilityState
        .checked,
    ).toBe(false);
    await fireEvent.press(screen.getByRole('checkbox', { name: nomes.dor_nas_pernas }));
    expect(
      screen.getByRole('checkbox', { name: textos.checkin.sintomas.semSintomas }).props
        .accessibilityState.checked,
    ).toBe(false);
    for (const nivel of [1, 2, 3] as const) {
      const opcao = screen.getByRole('checkbox', {
        name: nomes.dor_nas_pernas + ', ' + textos.checkin.sintomas.intensidades[nivel],
      });
      expect(opcao).toHaveStyle({ backgroundColor: coresIntensidade[nivel].fundo });
      await fireEvent.press(opcao);
    }
    expect(
      screen.getByRole('checkbox', { name: nomes.dor_nas_pernas }).props.accessibilityState
        .checked,
    ).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: textos.checkin.registrar }));
    expect(await screen.findByText(textos.checkin.sintomasVazios)).toBeTruthy();
    expect(api.registrarCheckin).not.toHaveBeenCalled();
  });

  it('permite abrir e cancelar outro registro sem perder o painel atual', async () => {
    await abrir();
    await screen.findByText('Folicular');
    await fireEvent.press(screen.getByRole('button', { name: textos.checkin.hoje.novo }));
    expect(screen.getByRole('header', { name: textos.checkin.titulo })).toBeTruthy();
    expect(screen.queryByText('Folicular')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: textos.checkin.cancelar }));
    expect(await screen.findByText('Folicular')).toBeTruthy();
  });
});
