import type { ComponentProps } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { duracoes, molaToque, useMovimentoReduzido } from './movimento';

const PressableAnimado = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style'> & {
  /** Escala ao pressionar; o padrão é 0.96. */
  escalaPressionado?: number;
  /** Estilo fixo (não uma função): quem usa passa o estado marcado e o desabilitado aqui. */
  style?: StyleProp<ViewStyle>;
};

/**
 * Pressable com retorno de toque em escala: encolhe depressa ao pressionar e volta
 * com uma mola leve. Com "remover animações" ligado, a escala não muda.
 */
export function Pressionavel({
  escalaPressionado = 0.96,
  style,
  onPressIn,
  onPressOut,
  ...rest
}: Props) {
  const reduzido = useMovimentoReduzido();
  const escala = useSharedValue(1);
  const animado = useAnimatedStyle(() => ({ transform: [{ scale: escala.value }] }));

  const aoPressionar: PressableProps['onPressIn'] = (evento) => {
    if (!reduzido) {
      escala.set(withTiming(escalaPressionado, { duration: duracoes.toque }));
    }
    onPressIn?.(evento);
  };
  const aoSoltar: PressableProps['onPressOut'] = (evento) => {
    if (!reduzido) {
      escala.set(withSpring(1, molaToque));
    }
    onPressOut?.(evento);
  };

  return (
    <PressableAnimado
      {...(rest as ComponentProps<typeof PressableAnimado>)}
      onPressIn={aoPressionar}
      onPressOut={aoSoltar}
      style={[style, animado]}
    />
  );
}
