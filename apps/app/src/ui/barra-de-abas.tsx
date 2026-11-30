import { useEffect, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { BottomTabBarProps } from 'expo-router/js-tabs';

import { duracoes, molaSuave, molaToque, useMovimentoReduzido } from './movimento';
import { Pressionavel } from './pressionavel';
import { cores, espaco } from './tema';

const ALTURA = 60;
const SALTO = 4;
const ESCALA_ATIVA = 1.15;

/**
 * Barra das 5 abas (substitui a padrão do navegador): uma pílula `blush` atrás da
 * aba ativa desliza até a aba tocada e o ícone ativo dá um salto. Cores, ícones,
 * rótulos e o estado `selected` são os mesmos de antes; a pílula é só decoração e
 * fica escondida do leitor de tela. Plum e inkSoft sobre branco passam no AA (RNF11).
 */
export function BarraDeAbas({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const reduzido = useMovimentoReduzido();
  const [largura, setLargura] = useState(0);
  const posicao = useSharedValue(state.index);
  const larguraAba = largura / state.routes.length;

  useEffect(() => {
    if (reduzido) posicao.set(state.index);
    else posicao.set(withSpring(state.index, molaSuave));
  }, [state.index, reduzido, posicao]);

  const estiloPilula = useAnimatedStyle(() => ({
    width: larguraAba,
    transform: [{ translateX: posicao.value * larguraAba }],
  }));

  return (
    <View
      style={[styles.barra, { height: ALTURA + insets.bottom, paddingBottom: insets.bottom }]}
      onLayout={(e: LayoutChangeEvent) => setLargura(e.nativeEvent.layout.width)}>
      <Animated.View
        testID="pilula-aba"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[styles.pilulaFaixa, estiloPilula]}>
        <View style={styles.pilula} />
      </Animated.View>
      <View role="tablist" style={styles.abas}>
        {state.routes.map((rota, indice) => {
          const { options } = descriptors[rota.key];
          const ativa = indice === state.index;
          const cor = ativa ? cores.plum : cores.inkSoft;
          const titulo = options.title ?? rota.name;
          return (
            <Pressionavel
              key={rota.key}
              accessibilityRole="tab"
              accessibilityLabel={options.tabBarAccessibilityLabel}
              accessibilityState={{ selected: ativa }}
              escalaPressionado={0.94}
              onPress={() => {
                const evento = emitter.emit({
                  type: 'tabPress',
                  target: rota.key,
                  canPreventDefault: true,
                });
                if (!ativa && !evento.defaultPrevented) navigateToTab(rota.key);
              }}
              style={styles.aba}>
              <IconeDaAba ativa={ativa}>
                {options.tabBarIcon?.({ focused: ativa, color: cor, size: 24 })}
              </IconeDaAba>
              <Text style={[styles.rotulo, { color: cor }]}>{titulo}</Text>
            </Pressionavel>
          );
        })}
      </View>
    </View>
  );
}

function IconeDaAba({ ativa, children }: { ativa: boolean; children: React.ReactNode }) {
  const reduzido = useMovimentoReduzido();
  const salto = useSharedValue(0);
  const escala = useSharedValue(1);

  useEffect(() => {
    if (!ativa || reduzido) return;
    salto.set(
      withSequence(withTiming(-SALTO, { duration: duracoes.toque * 2 }), withSpring(0, molaToque)),
    );
    escala.set(
      withSequence(
        withTiming(ESCALA_ATIVA, { duration: duracoes.toque * 2 }),
        withSpring(1, molaToque),
      ),
    );
  }, [ativa, reduzido, salto, escala]);

  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateY: salto.value }, { scale: escala.value }],
  }));
  return <Animated.View style={estilo}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  barra: {
    backgroundColor: cores.white,
    borderTopWidth: 1,
    borderTopColor: cores.blush,
  },
  abas: { flex: 1, flexDirection: 'row' },
  aba: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  rotulo: { fontSize: 12, fontWeight: '600' },
  pilulaFaixa: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: ALTURA,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pilula: {
    width: '78%',
    height: ALTURA - espaco.sm * 2,
    borderRadius: 999,
    backgroundColor: cores.blush,
  },
});
