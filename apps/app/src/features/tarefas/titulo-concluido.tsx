import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useEffect } from 'react';

import { Texto } from '@/ui/componentes';
import { curvaSuave, duracoes, useMovimentoReduzido } from '@/ui/movimento';
import { cores, espaco } from '@/ui/tema';

const CaminhoAnimado = Animated.createAnimatedComponent(Path);

// Traço do check (viewBox 24) e o comprimento dele, para o desenho por dash.
const CHECK = 'M5 12.5 L10 17.5 L19 7';
const COMPRIMENTO = 20;
const ATRASO_RISCO = 250;

/**
 * Título da tarefa no detalhe. Concluída, ganha um check desenhado ao lado e uma
 * linha que risca o título (250 ms depois). Os dois são só decoração: ficam
 * escondidos do leitor de tela, que já ouve "concluída" na confirmação.
 */
export function TituloDaTarefa({ titulo, concluida }: { titulo: string; concluida: boolean }) {
  if (!concluida) return <Texto style={styles.titulo}>{titulo}</Texto>;
  return (
    <View style={styles.linha}>
      <CheckDesenhado />
      <View style={styles.textoComRisco}>
        <Texto style={styles.titulo}>{titulo}</Texto>
        <Risco />
      </View>
    </View>
  );
}

function CheckDesenhado() {
  const reduzido = useMovimentoReduzido();
  const progresso = useSharedValue(reduzido ? 1 : 0);
  useEffect(() => {
    if (!reduzido) {
      progresso.set(withTiming(1, { duration: duracoes.curta, easing: curvaSuave }));
    }
  }, [reduzido, progresso]);
  const propriedades = useAnimatedProps(() => ({
    strokeDashoffset: COMPRIMENTO * (1 - progresso.value),
  }));
  return (
    <View
      testID="check-concluida"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Svg width={24} height={24} viewBox="0 0 24 24">
        <CaminhoAnimado
          d={CHECK}
          fill="none"
          stroke={cores.plum}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={COMPRIMENTO}
          animatedProps={propriedades}
        />
      </Svg>
    </View>
  );
}

function Risco() {
  const reduzido = useMovimentoReduzido();
  const progresso = useSharedValue(reduzido ? 1 : 0);
  useEffect(() => {
    if (!reduzido) {
      progresso.set(
        withDelay(ATRASO_RISCO, withTiming(1, { duration: duracoes.curta, easing: curvaSuave })),
      );
    }
  }, [reduzido, progresso]);
  const estilo = useAnimatedStyle(() => ({ width: `${progresso.value * 100}%` }));
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.risco, estilo]}
    />
  );
}

const styles = StyleSheet.create({
  titulo: { fontWeight: '700' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.xs },
  textoComRisco: { flexShrink: 1, justifyContent: 'center' },
  risco: {
    position: 'absolute',
    left: 0,
    height: 2,
    top: '50%',
    backgroundColor: cores.ink,
  },
});
