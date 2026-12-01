import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  estimarPorSintomas,
  type Checkin,
  type CheckinsDoDia,
  type EstimativaPorSintomas,
} from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { coresIntensidade } from '@/ui/tema';
import { CartaoCheckin } from './cartao-checkin';

jest.mock('@/api/endpoints', () => ({
  api: {
    checkinsDeHoje: jest.fn(),
    registrarCheckin: jest.fn(),
    corrigirCheckin: jest.fn(),
    ciclo: jest.fn(),
    estimarFasePorSintomas: jest.fn(),
  },
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/sessao/sessao', () => ({
  useSessao: () => ({ conta: { fuso: 'America/Sao_Paulo' } }),
}));

const t = textos.faseDoRegistro;
const nomes = textos.checkin.sintomas.nomes;
const registro: Checkin = {
  id: 'registro',
  dataLocal: '2026-11-30',
  criadoEm: '2026-11-30T12:00:00Z',
  atualizadoEm: '2026-11-30T12:00:00Z',
  disposicao: 2,
  semSintomas: false,
  sintomas: [{ sintoma: 'colica', intensidade: 1 }],
  origem: 'registro',
};
const chaveHoje = ['checkins', 'hoje'];

describe('HU08: sintomas do registro, sem usar a estimativa por datas', () => {
  let cliente: QueryClient;
  beforeEach(() => {
    jest.clearAllMocks();
    cliente = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: Infinity },
      },
    });
    jest.mocked(api.checkinsDeHoje).mockResolvedValue({ vigente: registro, registros: [registro] });
    jest
      .mocked(api.estimarFasePorSintomas)
      .mockImplementation(async ({ sintomas }) => estimarPorSintomas(sintomas));
    jest.mocked(api.registrarCheckin).mockResolvedValue(registro);
    // Mesmo sem perfil e com a consulta de datas indisponivel, a HU08 deve funcionar.
    jest.mocked(api.ciclo).mockRejectedValue(new Error('HU05 nao deve ser consultada'));
  });
  afterEach(() => cliente.clear());
  const abrir = () =>
    render(
      <QueryClientProvider client={cliente}>
        <CartaoCheckin />
      </QueryClientProvider>,
    );

  it('envia somente os sintomas e mostra a fase sem outro formulario ou consulta a datas', async () => {
    await abrir();
    expect(await screen.findByText(t.associados([nomes.colica]))).toBeTruthy();
    expect(api.estimarFasePorSintomas).toHaveBeenCalledWith({ sintomas: ['colica'] });
    expect(api.ciclo).not.toHaveBeenCalled();
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(api.registrarCheckin).not.toHaveBeenCalled();
    expect(screen.queryByText(/datas do seu ciclo/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /comparar estilos/i })).toBeNull();
  });

  it('salvar o primeiro registro aciona a estimativa automaticamente', async () => {
    jest.mocked(api.checkinsDeHoje).mockResolvedValue({ vigente: null, registros: [] });
    await abrir();
    await fireEvent.press(
      await screen.findByRole('radio', { name: textos.checkin.disposicao.niveis[2] }),
    );
    await fireEvent.press(screen.getByRole('checkbox', { name: nomes.colica }));
    await fireEvent.press(screen.getByRole('button', { name: textos.checkin.registrar }));
    expect(await screen.findByText(t.associados([nomes.colica]))).toBeTruthy();
    expect(api.registrarCheckin).toHaveBeenCalledTimes(1);
    expect(api.registrarCheckin).toHaveBeenCalledWith({
      disposicao: 2,
      semSintomas: false,
      sintomas: [{ sintoma: 'colica', intensidade: 1 }],
    });
  });

  it('nao consulta uma estimativa antes de haver registro', async () => {
    jest.mocked(api.checkinsDeHoje).mockResolvedValue({ vigente: null, registros: [] });
    await abrir();
    await screen.findByRole('button', { name: textos.checkin.registrar });
    expect(api.estimarFasePorSintomas).not.toHaveBeenCalled();
    expect(api.ciclo).not.toHaveBeenCalled();
  });

  it('registra dor nas pernas moderada com disposicao alta e mostra possibilidades', async () => {
    jest.mocked(api.checkinsDeHoje).mockResolvedValue({ vigente: null, registros: [] });
    jest
      .mocked(api.registrarCheckin)
      .mockImplementation(async (dados) => ({ ...registro, ...dados }));
    await abrir();
    const alta = await screen.findByRole('radio', { name: textos.checkin.disposicao.niveis[3] });
    await fireEvent.press(alta);
    expect(alta).toHaveStyle({ backgroundColor: coresIntensidade[3].fundo });
    await fireEvent.press(screen.getByRole('checkbox', { name: nomes.dor_nas_pernas }));
    await fireEvent.press(
      screen.getByRole('checkbox', {
        name: `${nomes.dor_nas_pernas}, ${textos.checkin.sintomas.intensidades[1]}`,
      }),
    );
    await fireEvent.press(screen.getByRole('button', { name: textos.checkin.registrar }));
    expect(await screen.findByText(t.variasFases)).toBeTruthy();
    expect(api.registrarCheckin).toHaveBeenCalledWith({
      disposicao: 3,
      semSintomas: false,
      sintomas: [{ sintoma: 'dor_nas_pernas', intensidade: 2 }],
    });
    expect(api.estimarFasePorSintomas).toHaveBeenLastCalledWith({ sintomas: ['dor_nas_pernas'] });
    expect(screen.getByText(t.motivos.sem_associacao)).toBeTruthy();
  });

  it('preserva a exclusividade de sem sintomas e o ciclo de intensidades', async () => {
    jest.mocked(api.checkinsDeHoje).mockResolvedValue({ vigente: null, registros: [] });
    await abrir();
    await fireEvent.press(
      await screen.findByRole('radio', {
        name: textos.checkin.disposicao.niveis[1],
      }),
    );
    await fireEvent.press(screen.getByRole('checkbox', { name: nomes.dor_nas_pernas }));
    await fireEvent.press(
      screen.getByRole('checkbox', { name: textos.checkin.sintomas.semSintomas }),
    );
    expect(
      screen.getByRole('checkbox', { name: nomes.dor_nas_pernas }).props.accessibilityState.checked,
    ).toBe(false);
    await fireEvent.press(screen.getByRole('checkbox', { name: nomes.dor_nas_pernas }));
    expect(
      screen.getByRole('checkbox', { name: textos.checkin.sintomas.semSintomas }).props
        .accessibilityState.checked,
    ).toBe(false);
    for (const nivel of [1, 2, 3] as const) {
      const opcao = screen.getByRole('checkbox', {
        name: `${nomes.dor_nas_pernas}, ${textos.checkin.sintomas.intensidades[nivel]}`,
      });
      expect(opcao).toHaveStyle({ backgroundColor: coresIntensidade[nivel].fundo });
      await fireEvent.press(opcao);
    }
    expect(
      screen.getByRole('checkbox', { name: nomes.dor_nas_pernas }).props.accessibilityState.checked,
    ).toBe(false);
    await fireEvent.press(screen.getByRole('button', { name: textos.checkin.registrar }));
    expect(await screen.findByText(textos.checkin.sintomasVazios)).toBeTruthy();
    expect(api.registrarCheckin).not.toHaveBeenCalled();
  });

  it('corrigir os sintomas muda a estimativa de menstrual para lutea', async () => {
    await abrir();
    await screen.findByText(t.associados([nomes.colica]));
    const corrigido: Checkin = {
      ...registro,
      atualizadoEm: '2026-11-30T12:01:00Z',
      sintomas: [{ sintoma: 'irritabilidade', intensidade: 2 }],
    };
    await act(async () => {
      cliente.setQueryData<CheckinsDoDia>(chaveHoje, {
        vigente: corrigido,
        registros: [corrigido],
      });
    });
    expect(await screen.findByText(t.associados([nomes.irritabilidade]))).toBeTruthy();
    expect(screen.queryByText(t.associados([nomes.colica]))).toBeNull();
    expect(api.estimarFasePorSintomas).toHaveBeenLastCalledWith({ sintomas: ['irritabilidade'] });
  });

  it.each([
    { sintomas: ['cansaco'], fases: ['Menstrual', 'Lútea'], motivo: 'ambiguos' },
    { sintomas: ['inchaco'], fases: ['Ovulatória', 'Lútea'], motivo: 'ambiguos' },
    {
      sintomas: ['colica', 'irritabilidade'],
      fases: ['Menstrual', 'Lútea'],
      motivo: 'contraditorios',
    },
    {
      sintomas: ['ansiedade'],
      fases: ['Menstrual', 'Folicular', 'Ovulatória', 'Lútea'],
      motivo: 'sem_associacao',
    },
  ] as const)(
    'mostra possibilidades para $sintomas, sem desempatar por datas',
    async ({ sintomas, fases, motivo }) => {
      const atual: Checkin = {
        ...registro,
        sintomas: sintomas.map((sintoma) => ({ sintoma, intensidade: 1 })),
      };
      jest.mocked(api.checkinsDeHoje).mockResolvedValue({ vigente: atual, registros: [atual] });
      await abrir();
      expect(await screen.findByText(t.fasesCompativeis([...fases]))).toBeTruthy();
      expect(screen.getByText(t.motivos[motivo])).toBeTruthy();
      expect(api.ciclo).not.toHaveBeenCalled();
    },
  );

  it('sem sintomas nao inventa fase folicular nem usa o registro anterior', async () => {
    const novo: Checkin = { ...registro, id: 'novo', semSintomas: true, sintomas: [] };
    jest
      .mocked(api.checkinsDeHoje)
      .mockResolvedValue({ vigente: novo, registros: [novo, registro] });
    await abrir();
    expect(await screen.findByText(t.semSintomas)).toBeTruthy();
    expect(api.estimarFasePorSintomas).toHaveBeenCalledWith({ sintomas: [] });
    expect(screen.queryByText(t.associados([nomes.colica]))).toBeNull();
  });

  it('uma resposta antiga nao sobrescreve a estimativa do registro corrigido', async () => {
    let resolver!: (valor: EstimativaPorSintomas) => void;
    jest.mocked(api.estimarFasePorSintomas).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolver = resolve;
        }),
    );
    await abrir();
    await screen.findByText(t.carregando);
    const corrigido: Checkin = {
      ...registro,
      sintomas: [{ sintoma: 'irritabilidade', intensidade: 1 }],
    };
    await act(async () => {
      cliente.setQueryData<CheckinsDoDia>(chaveHoje, {
        vigente: corrigido,
        registros: [corrigido],
      });
    });
    await screen.findByText(t.associados([nomes.irritabilidade]));
    await act(async () => {
      resolver(estimarPorSintomas(['colica']));
    });
    expect(screen.getByText(t.associados([nomes.irritabilidade]))).toBeTruthy();
    expect(screen.queryByText(t.associados([nomes.colica]))).toBeNull();
  });

  it('erro da estimativa mantem o registro salvo e permite tentar novamente sem fallback por datas', async () => {
    jest.mocked(api.estimarFasePorSintomas).mockRejectedValueOnce(new Error('rede'));
    await abrir();
    expect(await screen.findByText(mensagemDeErro(new Error('rede')))).toBeTruthy();
    expect(screen.getByText(textos.checkin.hoje.titulo)).toBeTruthy();
    expect(api.ciclo).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: textos.conexao.tentarDeNovo }));
    expect(await screen.findByText(t.associados([nomes.colica]))).toBeTruthy();
  });
});
