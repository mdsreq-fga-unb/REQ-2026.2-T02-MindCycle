import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { textos } from '@/textos';
import { Chip, SeletorNivel } from './componentes';
import { cores, coresIntensidade } from './tema';

describe('HU04: cor da intensidade sem depender somente da cor', () => {
  it.each([1, 2, 3] as const)(
    'mostra a intensidade %s com cor e rotulo legivel',
    async (intensidade) => {
      const detalhe = textos.checkin.sintomas.intensidades[intensidade];
      await render(
        <Chip
          rotulo="Cólica"
          detalhe={detalhe}
          intensidade={intensidade}
          marcado
          onPress={jest.fn()}
        />,
      );
      expect(screen.getByRole('checkbox')).toHaveStyle({
        backgroundColor: coresIntensidade[intensidade].fundo,
      });
      expect(screen.getByText(detalhe)).toHaveStyle({ color: coresIntensidade[intensidade].texto });
      expect(screen.getByRole('checkbox').props.accessibilityState.checked).toBe(true);
    },
  );

  it('nao muda a cor dos chips de outros controles', async () => {
    await render(<Chip rotulo="Outra opção" marcado onPress={jest.fn()} />);
    expect(screen.getByRole('checkbox')).toHaveStyle({ backgroundColor: cores.rose });
  });

  it('um chip desmarcado nao mostra cor de intensidade', async () => {
    await render(<Chip rotulo="Cólica" intensidade={3} marcado={false} onPress={jest.fn()} />);
    expect(screen.getByRole('checkbox')).toHaveStyle({ backgroundColor: cores.white });
  });
});

describe('HU04: cores da disposicao', () => {
  it.each([1, 2, 3] as const)('diferencia o nivel %s selecionado', async (nivel) => {
    const rotulos = textos.checkin.disposicao.niveis;
    await render(
      <SeletorNivel
        rotulo="Disposição"
        rotulos={rotulos}
        valor={nivel}
        aoMudar={jest.fn()}
        colorirNiveis
      />,
    );
    expect(screen.getByRole('radio', { name: rotulos[nivel] })).toHaveStyle({
      backgroundColor: coresIntensidade[nivel].fundo,
    });
    expect(screen.getByText(rotulos[nivel])).toHaveStyle({
      color: coresIntensidade[nivel].texto,
    });
    expect(
      screen.getByRole('radio', { name: rotulos[nivel] }).props.accessibilityState.checked,
    ).toBe(true);
    const outro = nivel === 1 ? 2 : 1;
    expect(screen.getByRole('radio', { name: rotulos[outro] })).toHaveStyle({
      backgroundColor: cores.white,
    });
  });

  it('preserva a aparencia dos seletores de outras funcionalidades', async () => {
    const rotulos = textos.checkin.disposicao.niveis;
    await render(
      <SeletorNivel rotulo="Outro controle" rotulos={rotulos} valor={3} aoMudar={jest.fn()} />,
    );
    expect(screen.getByRole('radio', { name: rotulos[3] })).toHaveStyle({
      backgroundColor: cores.rose,
    });
  });

  it('mantem a cor forte no indicador depois que o layout e medido', async () => {
    const rotulos = textos.checkin.disposicao.niveis;
    const tela = await render(
      <SeletorNivel rotulo="Disposição" rotulos={rotulos} valor={3} aoMudar={jest.fn()} colorirNiveis />,
    );
    await fireEvent(screen.getByRole('radio', { name: rotulos[3] }), 'layout', {
      nativeEvent: { layout: { x: 208, y: 0, width: 100, height: 44 } },
    });
    expect(screen.getByRole('radio', { name: rotulos[3] })).toHaveStyle({
      backgroundColor: 'transparent',
    });
    expect(screen.getByTestId('indicador-nivel', { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: coresIntensidade[3].fundo,
    });
    await tela.rerender(
      <SeletorNivel rotulo="Disposição" rotulos={rotulos} valor={1} aoMudar={jest.fn()} colorirNiveis />,
    );
    expect(screen.getByTestId('indicador-nivel', { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: coresIntensidade[1].fundo,
    });
  });
});
