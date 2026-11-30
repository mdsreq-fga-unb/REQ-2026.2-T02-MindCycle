import type { PropsWithChildren } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { useMovimentoReduzido } from './movimento';
import { ajusteDeLayout, entradaDeEstado, saidaDeEstado } from './transicoes';

/**
 * Bloco de uma lista curta que entra, sai e se reposiciona sem pulo, como um
 * formulário que abre no meio da lista ou um item excluído.
 */
export function BlocoAnimado({ style, children }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const reduzido = useMovimentoReduzido();
  return (
    <Animated.View
      style={style}
      layout={ajusteDeLayout(reduzido)}
      entering={entradaDeEstado(reduzido)}
      exiting={saidaDeEstado}>
      {children}
    </Animated.View>
  );
}
