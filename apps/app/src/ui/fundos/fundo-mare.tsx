import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useEffect } from 'react';

import { useMovimentoReduzido } from '../movimento';
import { cores } from '../tema';

export const ALTURA_MARE = 64;

// Cada onda repete o traçado do símbolo "Maré" (duas curvas por período) por toda a
// largura. O período divide o bloco em partes inteiras, então o loop emenda sem salto.
const SEGMENTOS_POR_BLOCO = 8;

function tracoDaOnda(bloco: number, y: number, amplitude: number, fechar: boolean): string {
  const w = bloco / SEGMENTOS_POR_BLOCO;
  let d = `M0 ${y}`;
  for (let i = 0; i < SEGMENTOS_POR_BLOCO * 2; i++) {
    const x = i * w;
    const a = i % 2 === 0 ? -amplitude : amplitude;
    d += ` C ${x + w * 0.37} ${y + a} ${x + w * 0.63} ${y - a} ${x + w} ${y}`;
  }
  return fechar ? `${d} L ${bloco * 2} ${ALTURA_MARE} L 0 ${ALTURA_MARE} Z` : d;
}

type Onda = {
  duracao: number;
  /** Sentido contrário: desliza para a direita em vez de para a esquerda. */
  inversa?: boolean;
  y: number;
  amplitude: number;
  opacidade: number;
  cor: string;
  preenchida: boolean;
};

function OndaAnimada({ onda, bloco, parado }: { onda: Onda; bloco: number; parado: boolean }) {
  const deslocamento = useSharedValue(onda.inversa ? -bloco : 0);

  useEffect(() => {
    if (parado) {
      return;
    }
    const de = onda.inversa ? -bloco : 0;
    const ate = onda.inversa ? 0 : -bloco;
    deslocamento.value = de;
    deslocamento.value = withRepeat(
      withTiming(ate, { duration: onda.duracao, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(deslocamento);
  }, [parado, bloco, onda.duracao, onda.inversa, deslocamento]);

  const estilo = useAnimatedStyle(() => ({ transform: [{ translateX: deslocamento.value }] }));

  return (
    <Animated.View style={[styles.onda, { width: bloco * 2, opacity: onda.opacidade }, estilo]}>
      <Svg width={bloco * 2} height={ALTURA_MARE}>
        <Path
          d={tracoDaOnda(bloco, onda.y, onda.amplitude, onda.preenchida)}
          fill={onda.preenchida ? onda.cor : 'none'}
          stroke={onda.preenchida ? 'none' : onda.cor}
          strokeWidth={3}
          strokeLinecap="round"
        />
      </Svg>
    </Animated.View>
  );
}

/**
 * Fundo das abas: três ondas numa faixa fixa acima da barra de abas, fora da
 * rolagem. O texto nunca passa por cima delas, então o contraste não muda.
 * A onda do meio usa a cor da fase de hoje.
 */
export function FundoMare({ cor }: { cor: string }) {
  const reduzido = useMovimentoReduzido();
  const { width } = useWindowDimensions();
  const bloco = Math.max(width, 360);

  const ondas: Onda[] = [
    { duracao: 26000, y: 20, amplitude: 8, opacidade: 0.55, cor: cores.coral, preenchida: false },
    { duracao: 34000, inversa: true, y: 32, amplitude: 9, opacidade: 0.3, cor, preenchida: true },
    { duracao: 44000, y: 42, amplitude: 7, opacidade: 0.4, cor: cores.lilac, preenchida: true },
  ];

  return (
    <View
      testID="fundo-mare"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.faixa}>
      {ondas.map((onda, i) => (
        <OndaAnimada key={i} onda={onda} bloco={bloco} parado={reduzido} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  faixa: { height: ALTURA_MARE, overflow: 'hidden' },
  onda: { position: 'absolute', left: 0, top: 0, height: ALTURA_MARE },
});
