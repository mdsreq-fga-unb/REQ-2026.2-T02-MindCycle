import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';

import Cadastro from '@/app/cadastro';
import { textos } from '@/textos';

const mockCadastrar = jest.fn<(dados: { email: string; senha: string }) => Promise<void>>();
jest.mock('@/sessao/sessao', () => ({
  useSessao: () => ({ cadastrar: mockCadastrar }),
}));
jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));

const t = textos.cadastro;

async function preencher(email: string, senha: string) {
  await render(<Cadastro />);
  await fireEvent.changeText(screen.getByLabelText(t.email), email);
  await fireEvent.changeText(screen.getByLabelText(t.senha), senha);
}

describe('Cadastro: aviso da senha junto do campo (HU25)', () => {
  beforeEach(() => {
    mockCadastrar.mockReset();
    mockCadastrar.mockResolvedValue(undefined);
  });

  it('enquanto digita, diz quantos caracteres faltam', async () => {
    await preencher('ana@exemplo.com', 'abcde');
    expect(screen.getByText(t.requisito.faltam(3))).toBeTruthy();
  });

  it('com 8 ou mais, o requisito aparece cumprido', async () => {
    await preencher('ana@exemplo.com', 'abcdefgh');
    expect(screen.getByText(t.requisito.cumprido)).toBeTruthy();
  });

  it('senha curta não vai para a API e o erro fica colado no campo', async () => {
    await preencher('ana@exemplo.com', 'abcde');
    await fireEvent.press(screen.getByRole('button', { name: t.botao }));

    expect(mockCadastrar).not.toHaveBeenCalled();
    expect(screen.getByText(t.erros.senhaCurta(3))).toBeTruthy();
    expect(screen.queryByText(textos.erros.validacao)).toBeNull();
  });

  it('e-mail inválido também ganha erro no próprio campo', async () => {
    await preencher('ana@', 'abcdefgh');
    await fireEvent.press(screen.getByRole('button', { name: t.botao }));

    expect(mockCadastrar).not.toHaveBeenCalled();
    expect(screen.getByText(t.erros.emailInvalido)).toBeTruthy();
  });

  it('o erro some quando a pessoa volta a digitar', async () => {
    await preencher('ana@exemplo.com', 'abcde');
    await fireEvent.press(screen.getByRole('button', { name: t.botao }));
    await fireEvent.changeText(screen.getByLabelText(t.senha), 'abcdef');

    expect(screen.queryByText(t.erros.senhaCurta(3))).toBeNull();
    expect(screen.getByText(t.requisito.faltam(2))).toBeTruthy();
  });

  it('com tudo certo, cria a conta', async () => {
    await preencher('ana@exemplo.com', 'abcdefgh');
    await fireEvent.press(screen.getByRole('button', { name: t.botao }));

    expect(mockCadastrar).toHaveBeenCalledWith({ email: 'ana@exemplo.com', senha: 'abcdefgh' });
  });
});
