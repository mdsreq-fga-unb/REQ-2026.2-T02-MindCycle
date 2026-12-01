import { describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import type { RetrospectivaDTO } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import ComparacaoMensalTela from '@/app/(app)/comparacao-mensal';
import { textos } from '@/textos';

jest.mock('@/api/endpoints', () => ({ api: { retrospectivaMensal: jest.fn() } }));
jest.mock('@/features/ciclo/consulta', () => ({ useCiclo: () => ({ data: { inicios: [] } }) }));
jest.mock('@/sessao/sessao', () => ({ useSessao: () => ({ conta: { fuso: 'America/Sao_Paulo' } }) }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ ano: '2025', mes: '10' }),
}));

const t = textos.comparacaoMensal;

// Setembro sem tarefas registradas; os outros meses com algumas.
jest.mocked(api.retrospectivaMensal).mockImplementation(async (ano: number, mes: number) => ({
  ano,
  mes,
  ciclo: null,
  checkins: { diasComRegistro: mes, diasSemSintomas: 0, registros: [] },
  tarefas: mes === 9 ? null : { concluidas: mes - 5, lista: [] },
  atividades: null,
}) satisfies RetrospectivaDTO);

async function abrir() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  await render(
    <QueryClientProvider client={cliente}>
      <ComparacaoMensalTela />
    </QueryClientProvider>,
  );
  await screen.findAllByLabelText(t.lido('Outubro', t.registros.unidade(10)));
}

describe('Comparação de meses (HU31)', () => {
  it('abre com o mês vindo da retrospectiva e o anterior, com o nome em cada barra', async () => {
    await abrir();
    expect(screen.getByLabelText(t.lido('Setembro', t.registros.unidade(9)))).toBeTruthy();
    expect(screen.getByText(t.frase('mais', t.registros.unidade(1), 'Outubro', 'Setembro'))).toBeTruthy();
  });

  it('mês sem registro numa seção aparece como tal, sem virar zero', async () => {
    await abrir();
    // Ciclo, tarefas e acolhimento: setembro não tem registro de nenhum dos três.
    expect(screen.getAllByLabelText(t.lido('Setembro', t.semRegistro))).toHaveLength(3);
    expect(screen.getByLabelText(t.lido('Outubro', t.tarefas.unidade(5)))).toBeTruthy();
  });

  it('adiciona um terceiro mês e deixa tirar, sem ficar com menos de dois', async () => {
    await abrir();
    expect(screen.queryByLabelText(t.tirar('Setembro'))).toBeNull();

    await fireEvent.press(screen.getByLabelText(t.adicionarLido));
    // A folha abre no ano de hoje; agosto de 2025 fica um ano antes.
    const anoDeHoje = new Date().getFullYear();
    for (let ano = anoDeHoje; ano > 2025; ano--) {
      await fireEvent.press(screen.getByLabelText(t.folha.anoAnterior));
    }
    await fireEvent.press(screen.getByLabelText(t.mes(2025, 8)));
    await screen.findByLabelText(t.lido('Agosto', t.registros.unidade(8)));

    await fireEvent.press(screen.getByLabelText(t.tirar('Agosto')));
    expect(screen.queryByLabelText(t.lido('Agosto', t.registros.unidade(8)))).toBeNull();
    expect(screen.queryByLabelText(t.tirar('Setembro'))).toBeNull();
  });
});
