import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { curvaSuave, duracoes } from '@/ui/movimento';
import { cores, raio } from '@/ui/tema';

export const duracaoOndaEdicao = duracoes.curta;

export type OrigemOnda = { x: number; y: number; largura: number; altura: number };

export function OndaEdicao({ x, y, largura, altura }: OrigemOnda) {
  const progresso = useSharedValue(0);
  const alcance = Math.hypot(Math.max(x, largura - x), Math.max(y, altura - y));
  useEffect(() => {
    progresso.set(withTiming(1, { duration: duracaoOndaEdicao, easing: curvaSuave }));
    return () => cancelAnimation(progresso);
  }, [progresso]);
  const animacao = useAnimatedStyle(() => ({
    transform: [{ scale: Math.max(0.001, progresso.get()) }],
    opacity: 0.26 - progresso.get() * 0.1,
  }));

  return (
    <View
      testID="onda-edicao"
      pointerEvents="none"
      aria-hidden
      style={[StyleSheet.absoluteFill, styles.recorte]}
    >
      <Animated.View
        testID="circulo-onda-edicao"
        style={[
          styles.onda,
          {
            width: alcance * 2,
            height: alcance * 2,
            borderRadius: alcance,
            left: x - alcance,
            top: y - alcance,
          },
          animacao,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  recorte: { overflow: 'hidden', borderRadius: raio.cartao },
  onda: {
    position: 'absolute',
    backgroundColor: cores.rose,
    borderWidth: 1,
    borderColor: cores.roseDeep,
  },
});
