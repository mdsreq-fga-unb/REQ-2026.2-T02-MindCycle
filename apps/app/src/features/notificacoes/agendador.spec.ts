import { describe, expect, it, jest } from '@jest/globals';
import * as Notifications from 'expo-notifications';

import { agendadorDoAparelho } from './agendador';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
}));

const ler = jest.mocked(Notifications.getPermissionsAsync);
const pedir = jest.mocked(Notifications.requestPermissionsAsync);

const status = (granted: boolean, situacao: string, canAskAgain: boolean) =>
  ({ granted, status: situacao, canAskAgain, expires: 'never' }) as never;

describe('Estado da permissão do aparelho (HU29)', () => {
  it.each([
    ['concedida', status(true, 'granted', true)],
    ['pode-pedir', status(false, 'undetermined', true)],
    // Recusada uma vez, o Android ainda mostra o diálogo.
    ['pode-pedir', status(false, 'denied', true)],
    // Recusada ou fechada mais vezes, o pedido volta na hora, sem diálogo.
    ['bloqueada', status(false, 'denied', false)],
  ] as const)('%s', async (esperado, nativo) => {
    ler.mockResolvedValue(nativo);
    pedir.mockResolvedValue(nativo);
    expect(await agendadorDoAparelho.permissao()).toBe(esperado);
    expect(await agendadorDoAparelho.pedirPermissao()).toBe(esperado);
  });
});
