import { describe, expect, it, jest } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, renderHook, screen } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';

import { useAtualizarTela } from './atualizar-tela';
import { Tela, Texto } from './componentes';

function comCliente() {
  const client = new QueryClient();
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

describe('useAtualizarTela', () => {
  it('refaz as consultas ativas da tela', async () => {
    const { client, wrapper } = comCliente();
    const refazer = jest.spyOn(client, 'refetchQueries').mockResolvedValue();
    const { result } = await renderHook(() => useAtualizarTela(), { wrapper });
    await result.current();
    expect(refazer).toHaveBeenCalledWith({ type: 'active' });
  });

  it('repassa a falha de rede, para o gesto parar de girar', async () => {
    const { client, wrapper } = comCliente();
    jest.spyOn(client, 'refetchQueries').mockRejectedValue(new Error('sem rede'));
    const { result } = await renderHook(() => useAtualizarTela(), { wrapper });
    await expect(result.current()).rejects.toThrow('sem rede');
  });
});

describe('Tela com puxar para atualizar', () => {
  it('mostra o conteúdo e esconde a lua do leitor de tela', async () => {
    await render(
      <Tela naAba aoAtualizar={async () => {}}>
        <Texto>conteudo</Texto>
      </Tela>,
    );
    expect(screen.getByText('conteudo')).toBeTruthy();
    expect(screen.queryByTestId('lua-atualizar')).toBeNull();
    expect(screen.getByTestId('lua-atualizar', { includeHiddenElements: true })).toBeTruthy();
  });
});
