import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useMovimentoReduzido } from '../movimento';
import { cores } from '../tema';

export const ALTURA_CEU = 140;

// Lua do logo (assets/brand/logo/icon-lua), mesmo traçado do símbolo "Maré".
const LUA =
  'M60 20 a30 30 0 1 0 0 60 30 30 0 1 0 0 -60 z M74 14 a27 27 0 1 1 0 54 27 27 0 1 1 0 -54 z';

// Posição (em %) e atraso (ms) de cada estrela. Fixos: o céu é sempre o mesmo.
const ESTRELAS = [
  { x: 6, y: 18, atraso: 0 },
  { x: 16, y: 62, atraso: 700 },
  { x: 27, y: 28, atraso: 1900 },
  { x: 38, y: 78, atraso: 1200 },
  { x: 47, y: 14, atraso: 2600 },
  { x: 56, y: 52, atraso: 400 },
  { x: 64, y: 84, atraso: 3000 },
  { x: 71, y: 30, atraso: 1600 },
  { x: 80, y: 66, atraso: 2300 },
];

function Estrela({ x, y, atraso, parada }: (typeof ESTRELAS)[number] & { parada: boolean }) {
  const brilho = useSharedValue(0.3);

  useEffect(() => {
    if (parada) {
      return;
    }
    brilho.value = 0.08;
    brilho.value = withDelay(
      atraso,
      withRepeat(withTiming(0.55, { duration: 2000, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
    return () => cancelAnimation(brilho);
  }, [parada, atraso, brilho]);

  const estilo = useAnimatedStyle(() => ({ opacity: brilho.value }));

  return <Animated.View style={[styles.estrela, { left: `${x}%`, top: `${y}%` }, estilo]} />;
}

/**
 * Cabeçalho decorativo das telas de entrada: lua cortada no canto e estrelas.
 * Rola junto com a tela e o texto começa abaixo, então não passa por cima de texto.
 */
export function FundoCeu() {
  const reduzido = useMovimentoReduzido();
  const flutuacao = useSharedValue(0.5);

  useEffect(() => {
    if (reduzido) {
      return;
    }
    flutuacao.value = 0;
    flutuacao.value = withRepeat(
      withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    return () => cancelAnimation(flutuacao);
  }, [reduzido, flutuacao]);

  const estiloLua = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(flutuacao.value, [0, 1], [-8, 8]) },
      { rotate: `${interpolate(flutuacao.value, [0, 1], [-3, 3])}deg` },
    ],
  }));

  return (
    <View
      testID="fundo-ceu"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.ceu}>
      {ESTRELAS.map((e, i) => (
        <Estrela key={i} {...e} parada={reduzido} />
      ))}
      <Animated.View style={[styles.lua, estiloLua]}>
        <Svg width={150} height={134} viewBox="20 10 90 80">
          <Defs>
            <LinearGradient id="luaDegrade" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={cores.rose} />
              <Stop offset="1" stopColor={cores.lilac} />
            </LinearGradient>
          </Defs>
          <Path d={LUA} fill="url(#luaDegrade)" fillRule="evenodd" opacity={0.5} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ceu: { height: ALTURA_CEU, overflow: 'hidden' },
  lua: { position: 'absolute', right: -44, top: 0 },
  estrela: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: cores.plum,
  },
});
