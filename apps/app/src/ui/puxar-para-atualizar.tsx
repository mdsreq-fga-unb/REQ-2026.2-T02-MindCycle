import { useEffect, type PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, ScrollView, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { molaSuave, useMovimentoReduzido } from './movimento';
import { cores } from './tema';

/** Distância (dp) do puxão, já com a resistência, a partir da qual soltar atualiza. */
export const LIMITE_PUXAO = 60;
const MAXIMO_PUXAO = 100;
const RESISTENCIA = 0.55;
const TAMANHO_LUA = 34;
const GIRO_MS = 900;

const CirculoAnimado = Animated.createAnimatedComponent(Circle);

/**
 * Rolagem com o puxar para atualizar: ao puxar a lista para baixo, a lua aparece e
 * vai de minguante a cheia conforme a distância. Passado o limite, ao soltar ela
 * gira enquanto `aoAtualizar` não termina; a lista volta com mola quando a promessa
 * resolve ou rejeita (a rede falhou: a lua só para, o "Tentar de novo" das telas
 * continua onde está). O puxão só começa com a rolagem no topo e roda junto da
 * rolagem, sem tirar toques dos filhos. A lua é decoração e fica escondida do leitor
 * de tela; com "remover animações", ela aparece cheia e parada.
 */
export function PuxarParaAtualizar({
  aoAtualizar,
  contentContainerStyle,
  children,
}: PropsWithChildren<{
  aoAtualizar: () => Promise<unknown>;
  contentContainerStyle?: StyleProp<ViewStyle>;
}>) {
  const reduzido = useMovimentoReduzido();
  const distancia = useSharedValue(0);
  const giro = useSharedValue(0);
  const rolagemY = useSharedValue(0);
  const atualizando = useSharedValue(false);
  const comecouNoTopo = useSharedValue(false);

  async function atualizar() {
    atualizando.set(true);
    distancia.set(reduzido ? LIMITE_PUXAO : withSpring(LIMITE_PUXAO, molaSuave));
    if (!reduzido) {
      giro.set(0);
      giro.set(
        withRepeat(withTiming(360, { duration: GIRO_MS, easing: Easing.linear }), -1, false),
      );
    }
    try {
      await aoAtualizar();
    } catch {
      // Falha de rede: a lista volta do mesmo jeito; a mensagem é de quem consulta.
    } finally {
      cancelAnimation(giro);
      giro.set(0);
      atualizando.set(false);
      distancia.set(reduzido ? 0 : withSpring(0, molaSuave));
    }
  }

  const puxao = usePanGesture({
    // Só desce: o gesto ativa depois de 10 dp para baixo e desiste se for de lado.
    activeOffsetY: 10,
    failOffsetX: [-24, 24],
    // Roda junto da rolagem, que continua dona dos toques e da rolagem normal. A
    // relação é declarada só no ScrollView: no Gesture Handler 3 ela vale para os dois
    // lados. Guardar o gesto da rolagem em estado (onGestureUpdate_…) recriaria o
    // gesto a cada render, em loop.
    onActivate: () => {
      'worklet';
      comecouNoTopo.set(rolagemY.get() <= 0 && !atualizando.get());
    },
    onUpdate: (evento) => {
      'worklet';
      if (!comecouNoTopo.get()) return;
      const puxado = Math.max(0, evento.translationY - 10) * RESISTENCIA;
      distancia.set(Math.min(puxado, MAXIMO_PUXAO));
    },
    onFinalize: () => {
      'worklet';
      if (!comecouNoTopo.get()) return;
      comecouNoTopo.set(false);
      if (distancia.get() >= LIMITE_PUXAO) {
        scheduleOnRN(atualizar);
      } else {
        distancia.set(withSpring(0, molaSuave));
      }
    },
  });

  // Com movimento reduzido, a lua cheia parada aparece só enquanto atualiza.
  useEffect(() => {
    if (reduzido) giro.set(0);
  }, [reduzido, giro]);

  const estiloConteudo = useAnimatedStyle(() => ({
    transform: [{ translateY: distancia.value }],
  }));
  const estiloLua = useAnimatedStyle(() => ({
    opacity: interpolate(distancia.value, [0, 16, LIMITE_PUXAO], [0, 0.6, 1], 'clamp'),
    transform: [
      { translateY: interpolate(distancia.value, [0, LIMITE_PUXAO], [-12, 0], 'clamp') },
      { rotate: `${giro.value}deg` },
    ],
  }));
  // A sombra desliza para fora do disco: minguante (a da marca) até a lua cheia.
  const sombra = useAnimatedProps(() => ({
    cx: reduzido && atualizando.value
      ? 130
      : interpolate(distancia.value, [0, LIMITE_PUXAO], [74, 130], 'clamp'),
  }));

  return (
    <View style={styles.area}>
      <Animated.View
        testID="lua-atualizar"
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.lua, estiloLua]}>
        <Svg width={TAMANHO_LUA} height={TAMANHO_LUA} viewBox="30 20 60 60">
          <Defs>
            <LinearGradient id="luaPuxar" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={cores.rose} />
              <Stop offset="1" stopColor={cores.lilac} />
            </LinearGradient>
          </Defs>
          <Circle cx={60} cy={50} r={30} fill="url(#luaPuxar)" />
          <CirculoAnimado cy={41} r={27} fill={cores.ground} animatedProps={sombra} />
        </Svg>
      </Animated.View>
      <GestureDetector gesture={puxao}>
        <Animated.View style={[styles.conteudo, estiloConteudo]}>
          <ScrollView
            contentContainerStyle={contentContainerStyle}
            keyboardShouldPersistTaps="handled"
            overScrollMode="never"
            scrollEventThrottle={16}
            onScroll={(evento) => rolagemY.set(evento.nativeEvent.contentOffset.y)}
            simultaneousWith={puxao}>
            {children}
          </ScrollView>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1 },
  conteudo: { flex: 1 },
  lua: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
