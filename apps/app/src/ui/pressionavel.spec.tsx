import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Pressionavel } from './pressionavel';

// Na @testing-library/react-native 14, render e fireEvent são assíncronos.

describe('Pressionavel', () => {
  it('repassa papel, rótulo e estado de acessibilidade e chama onPress', async () => {
    const onPress = jest.fn();
    await render(
      <Pressionavel
        accessibilityRole="checkbox"
        accessibilityLabel="Cólica"
        accessibilityState={{ checked: true }}
        onPress={onPress}>
        <Text>Cólica</Text>
      </Pressionavel>,
    );

    const item = screen.getByRole('checkbox', { name: 'Cólica' });
    expect(item).toBeChecked();
    await fireEvent.press(item);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('não chama onPress quando desabilitado', async () => {
    const onPress = jest.fn();
    await render(
      <Pressionavel accessibilityRole="button" accessibilityLabel="Salvar" disabled onPress={onPress}>
        <Text>Salvar</Text>
      </Pressionavel>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});
