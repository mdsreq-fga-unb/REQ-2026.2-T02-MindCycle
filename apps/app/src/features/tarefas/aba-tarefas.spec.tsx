import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';
import { router } from 'expo-router';

import Tarefas from '@/app/(app)/(abas)/tarefas';
import { textos } from '@/textos';
import { cores } from '@/ui/tema';
import { useTarefas } from './consulta';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('./consulta', () => ({ useTarefas: jest.fn() }));
jest.mock('@/sessao/sessao', () => ({
  useSessao: () => ({ conta: { hoje: '2026-11-15', fuso: 'America/Sao_Paulo' } }),
}));
jest.mock('@/features/ciclo/cor-da-fase', () => ({ useCorDaFaseHoje: () => '#EC6F9C' }));
jest.mock('@/ui/atualizar-tela', () => ({ useAtualizarTela: () => async () => {} }));

describe('Abas de tarefas', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    jest
      .mocked(useTarefas)
      .mockReturnValue({ data: [], isPending: false, isError: false } as unknown as ReturnType<
        typeof useTarefas
      >);
  });

  it('mantém somente Em aberto e Concluídas e troca a consulta ao selecionar', async () => {
    await render(<Tarefas />);
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(
      screen.getByRole('radio', { name: textos.tarefas.abertas }).props.accessibilityState
        .checked,
    ).toBe(true);
    expect(screen.queryByText('Até hoje')).toBeNull();
    expect(screen.queryByText('Próximos dias')).toBeNull();
    await fireEvent.press(screen.getByRole('radio', { name: textos.tarefas.concluidas }));
    expect(useTarefas).toHaveBeenLastCalledWith(true);
    expect(screen.getByText(textos.tarefas.concluidasVazias)).toBeTruthy();
  });

  it('mantém o acesso ao cadastro em destaque antes das abas', async () => {
    await render(<Tarefas />);
    await fireEvent.press(screen.getByText(textos.tarefas.novaTarefa));
    expect(router.push).toHaveBeenCalledWith('/tarefa-nova');
  });

  it('preenche somente a aba selecionada e transfere a cor ao trocar', async () => {
    await render(<Tarefas />);
    const abertas = screen.getByRole('radio', { name: textos.tarefas.abertas });
    const concluidas = screen.getByRole('radio', { name: textos.tarefas.concluidas });
    expect(abertas).toHaveStyle({ backgroundColor: cores.rose });
    expect(ReactNative.StyleSheet.flatten(concluidas.props.style).backgroundColor).toBeUndefined();
    await fireEvent.press(concluidas);
    expect(screen.getByRole('radio', { name: textos.tarefas.concluidas })).toHaveStyle({
      backgroundColor: cores.rose,
    });
    expect(
      ReactNative.StyleSheet.flatten(
        screen.getByRole('radio', { name: textos.tarefas.abertas }).props.style,
      ).backgroundColor,
    ).toBeUndefined();
  });

  it('empilha os controles com fonte ampliada sem reduzir a fonte', async () => {
    jest
      .spyOn(ReactNative, 'useWindowDimensions')
      .mockReturnValue({ width: 320, height: 640, scale: 1, fontScale: 2 });
    await render(<Tarefas />);
    const grupo = screen.getByTestId('modos-tarefas');
    expect(ReactNative.StyleSheet.flatten(grupo.props.style).flexDirection).toBe('column');
    await fireEvent.press(screen.getByRole('radio', { name: textos.tarefas.concluidas }));
    expect(
      screen.getByRole('radio', { name: textos.tarefas.concluidas }).props.accessibilityState
        .checked,
    ).toBe(true);
  });
});
