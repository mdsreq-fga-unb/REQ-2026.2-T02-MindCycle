import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Cartao } from './cartao';
import { LinhaDeLista } from './linha-de-lista';

describe('LinhaDeLista', () => {
  it('é um botão com o título como nome e chama onPress ao tocar', async () => {
    const aoTocar = jest.fn();
    await render(<LinhaDeLista titulo="Medicações" detalhe="2 cadastradas" onPress={aoTocar} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Medicações' }));

    expect(aoTocar).toHaveBeenCalledTimes(1);
    expect(screen.getByText('2 cadastradas')).toBeTruthy();
  });
});

describe('Cartao', () => {
  it('sem onPress, não vira botão', async () => {
    await render(
      <Cartao titulo="Suas tarefas">
        <Text>conteúdo</Text>
      </Cartao>,
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('header', { name: 'Suas tarefas' })).toBeTruthy();
  });

  it('com onPress, é um botão com o rótulo acessível dado', async () => {
    const aoTocar = jest.fn();
    await render(
      <Cartao onPress={aoTocar} rotuloAcessivel="Ver a tarefa Ler">
        <Text>Ler</Text>
      </Cartao>,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Ver a tarefa Ler' }));

    expect(aoTocar).toHaveBeenCalledTimes(1);
  });
});
