import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { SeletorNivel } from './componentes';

const rotulos = { 1: 'Baixa', 2: 'Média', 3: 'Alta' } as const;

describe('SeletorNivel', () => {
  it('toque em "Alta" chama aoMudar(3) e a opção fica marcada', async () => {
    const aoMudar = jest.fn();
    const { rerender } = await render(
      <SeletorNivel rotulo="Energia" rotulos={rotulos} aoMudar={aoMudar} />,
    );

    await fireEvent.press(screen.getByRole('radio', { name: 'Alta' }));
    expect(aoMudar).toHaveBeenLastCalledWith(3);

    await rerender(<SeletorNivel rotulo="Energia" rotulos={rotulos} valor={3} aoMudar={aoMudar} />);
    expect(screen.getByRole('radio', { name: 'Alta' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Baixa' })).not.toBeChecked();
  });

  // Ponto de atenção 3: um segundo toque logo depois vale, sem travar.
  it('um segundo toque em seguida também vale', async () => {
    const aoMudar = jest.fn();
    await render(<SeletorNivel rotulo="Energia" rotulos={rotulos} valor={3} aoMudar={aoMudar} />);

    await fireEvent.press(screen.getByRole('radio', { name: 'Baixa' }));
    expect(aoMudar).toHaveBeenLastCalledWith(1);
  });
});
