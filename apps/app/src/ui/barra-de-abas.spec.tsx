import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { BarraDeAbas } from './barra-de-abas';

const nomes = ['index', 'ciclo', 'tarefas', 'acolhimento', 'conta'];
const titulos = ['Hoje', 'Ciclo', 'Tarefas', 'Acolhimento', 'Conta'];

function montar(indice: number) {
  const routes = nomes.map((name) => ({ key: `${name}-k`, name }));
  const descriptors = Object.fromEntries(
    routes.map((rota, i) => [
      rota.key,
      {
        options: {
          title: titulos[i],
          tabBarAccessibilityLabel: titulos[i],
          tabBarIcon: () => <Text>icone</Text>,
        },
      },
    ]),
  );
  const navigateToTab = jest.fn<(chave: string) => void>();
  const emit = jest.fn<(evento: unknown) => { defaultPrevented: boolean }>(() => ({
    defaultPrevented: false,
  }));
  const props = {
    state: { index: indice, routes },
    descriptors,
    emitter: { emit },
    navigateToTab,
    insets: { top: 0, bottom: 0, left: 0, right: 0 },
  } as unknown as BottomTabBarProps;
  return { props, navigateToTab, emit };
}

describe('BarraDeAbas', () => {
  it('mostra 5 abas e marca só a ativa como selecionada', async () => {
    const { props } = montar(1);
    await render(<BarraDeAbas {...props} />);
    const abas = screen.getAllByRole('tab');
    expect(abas).toHaveLength(5);
    const selecionadas = abas.filter((aba) => aba.props.accessibilityState?.selected === true);
    expect(selecionadas).toHaveLength(1);
    expect(screen.getByRole('tab', { name: 'Ciclo', selected: true })).toBeTruthy();
  });

  it('navega para a rota da aba tocada, avisando o navegador do toque', async () => {
    const { props, navigateToTab, emit } = montar(1);
    await render(<BarraDeAbas {...props} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Tarefas' }));
    expect(emit).toHaveBeenCalledWith(expect.objectContaining({ type: 'tabPress' }));
    expect(navigateToTab).toHaveBeenCalledWith('tarefas-k');
  });

  it('não navega ao tocar na aba que já está ativa', async () => {
    const { props, navigateToTab } = montar(1);
    await render(<BarraDeAbas {...props} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Ciclo' }));
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('esconde a pílula do leitor de tela', async () => {
    const { props } = montar(0);
    await render(<BarraDeAbas {...props} />);
    expect(screen.queryByTestId('pilula-aba')).toBeNull();
    expect(screen.getByTestId('pilula-aba', { includeHiddenElements: true })).toBeTruthy();
  });
});
