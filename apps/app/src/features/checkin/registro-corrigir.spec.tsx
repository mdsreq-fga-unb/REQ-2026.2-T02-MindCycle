import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { router } from 'expo-router';
import type { Checkin } from '@mindcycle/shared';

import RegistroCorrigir from '@/app/(app)/registro-corrigir';
import { textos } from '@/textos';

const mockRegistro: Checkin = {
  id: 'r1',
  dataLocal: '2026-11-30',
  criadoEm: '2026-11-30T16:56:00.000Z',
  atualizadoEm: '2026-11-30T16:56:00.000Z',
  origem: 'registro',
  disposicao: 2,
  semSintomas: true,
  sintomas: [],
};

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), replace: jest.fn(), canGoBack: jest.fn(() => true) },
  useLocalSearchParams: () => ({ id: 'r1' }),
}));
jest.mock('@/features/checkin/consulta', () => ({
  useHistoricoCheckins: () => ({ data: [mockRegistro], isPending: false, isError: false }),
}));
// O formulário de verdade já tem os próprios testes; aqui só importa o que a tela faz ao salvar.
jest.mock('@/features/checkin/formulario-checkin', () => ({
  FormularioCheckin: ({ aoConcluir }: { aoConcluir: (checkin: Checkin) => void }) => {
    const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <Pressable accessibilityRole="button" onPress={() => aoConcluir(mockRegistro)}>
        <Text>Salvar correção</Text>
      </Pressable>
    );
  },
}));

describe('Corrigir registro (HU04)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('ao salvar a correção, volta para a tela de onde veio e anuncia que corrigiu', async () => {
    const anunciar = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    await render(<RegistroCorrigir />);

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar correção' }));

    expect(router.back).toHaveBeenCalledTimes(1);
    expect(anunciar).toHaveBeenCalledWith(textos.checkin.corrigido);
  });
});
