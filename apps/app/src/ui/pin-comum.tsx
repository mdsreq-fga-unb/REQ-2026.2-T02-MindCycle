import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { Pin } from '@mindcycle/shared';

import { textos } from '@/textos';

import { curvaSuave, duracoes, molaToque, useMovimentoReduzido } from './movimento';
import { cores, espaco } from './tema';

/** O resultado da conferência do PIN; a `chave` muda a cada tentativa, para o mesmo erro tocar de novo. */
export type RetornoPin = { tipo: 'acerto' | 'erro'; chave: number };

// Tempo para a usuária ver o último marcador cheio antes de a sequência recomeçar.
const PAUSA_APOS_COMPLETAR_MS = 300;

/** A sequência de toques ou dígitos de um PIN, em construção, e o que dá para fazer com ela. */
export function useSequenciaPin(
  tamanho: number,
  aoCompletar: (pin: Pin) => void,
  desabilitado?: boolean,
) {
  // A sequência mora num ref para que dois toques seguidos, antes de o React
  // renderizar, não se percam; `toques` só serve para redesenhar.
  const sequencia = useRef<number[]>([]);
  const [toques, setToques] = useState(0);
  const recomeco = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (recomeco.current) {
        clearTimeout(recomeco.current);
      }
    },
    [],
  );

  function adicionar(valor: number) {
    if (desabilitado || sequencia.current.length >= tamanho) {
      return;
    }
    sequencia.current = [...sequencia.current, valor];
    // Vibração leve a cada toque válido; sem vibrador, segue sem ela.
    Haptics.selectionAsync().catch(() => {});
    setToques(sequencia.current.length);
    if (sequencia.current.length === tamanho) {
      aoCompletar(sequencia.current);
      recomeco.current = setTimeout(() => {
        sequencia.current = [];
        setToques(0);
      }, PAUSA_APOS_COMPLETAR_MS);
    }
  }

  function apagarUltimo() {
    if (sequencia.current.length === 0 || sequencia.current.length >= tamanho) {
      return;
    }
    sequencia.current = sequencia.current.slice(0, -1);
    setToques(sequencia.current.length);
  }

  /** Esvazia a sequência, como depois de um erro. */
  function zerar() {
    if (recomeco.current) {
      clearTimeout(recomeco.current);
    }
    sequencia.current = [];
    setToques(0);
  }

  return {
    toques,
    adicionar,
    apagarUltimo,
    zerar,
    podeApagar: toques > 0 && toques < tamanho,
  };
}

/** Os marcadores de progresso; o "n de 4" é anunciado a cada toque. */
export function MarcadoresPin({ toques, total }: { toques: number; total: number }) {
  return (
    <View
      accessible
      accessibilityLabel={textos.pin.progresso(toques, total)}
      accessibilityLiveRegion="polite"
      style={styles.marcadores}>
      {Array.from({ length: total }, (_, i) => (
        <Marcador key={i} cheio={i < toques} />
      ))}
    </View>
  );
}

// Cada marcador que enche dá um pop de escala.
function Marcador({ cheio }: { cheio: boolean }) {
  const reduzido = useMovimentoReduzido();
  const escala = useSharedValue(1);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: escala.value }] }));
  const jaCheio = useRef(cheio);

  useEffect(() => {
    if (cheio && !jaCheio.current && !reduzido) {
      escala.set(withSequence(
        withTiming(1.3, { duration: duracoes.toque }),
        withSpring(1, molaToque),
      ));
    }
    jaCheio.current = cheio;
  }, [cheio, reduzido, escala]);

  return <Animated.View style={[styles.marcador, cheio && styles.marcadorCheio, estilo]} />;
}

/**
 * Reação da flor (ou do teclado) ao resultado da conferência. No erro, balança na
 * horizontal e a sequência é zerada. No acerto, gira 60° (quando `girar`) e encolhe
 * para 0.9, ignorando toques até o fim, e então chama `aoTerminarAcerto` (na hora,
 * com movimento reduzido).
 */
export function useRetornoPin({
  retorno,
  aoTerminarAcerto,
  zerar,
  girar,
}: {
  retorno?: RetornoPin;
  aoTerminarAcerto?: () => void;
  zerar: () => void;
  girar: boolean;
}) {
  const reduzido = useMovimentoReduzido();
  const balanco = useSharedValue(0);
  const giro = useSharedValue(0);
  const escala = useSharedValue(1);
  // Sempre a versão mais recente, sem refazer o efeito a cada render.
  const terminar = useRef(aoTerminarAcerto);
  const zerarRef = useRef(zerar);
  useEffect(() => {
    terminar.current = aoTerminarAcerto;
    zerarRef.current = zerar;
  });

  const tipo = retorno?.tipo;
  const chave = retorno?.chave;
  useEffect(() => {
    if (tipo === 'erro') {
      zerarRef.current();
      if (!reduzido) {
        const passo = duracoes.media / 6;
        balanco.value = withSequence(
          withTiming(-10, { duration: passo / 2 }),
          withTiming(10, { duration: passo }),
          withTiming(-8, { duration: passo }),
          withTiming(8, { duration: passo }),
          withTiming(-4, { duration: passo }),
          withTiming(0, { duration: passo / 2 }),
        );
      }
      return;
    }
    if (tipo === 'acerto') {
      if (reduzido) {
        terminar.current?.();
        return;
      }
      giro.value = withTiming(girar ? 60 : 0, { duration: duracoes.flor, easing: curvaSuave });
      escala.set(withTiming(0.9, { duration: duracoes.flor, easing: curvaSuave }));
      const espera = setTimeout(() => terminar.current?.(), duracoes.flor);
      return () => clearTimeout(espera);
    }
  }, [tipo, chave, reduzido, girar, balanco, giro, escala]);

  const estilo = useAnimatedStyle(() => ({
    transform: [
      { translateX: balanco.value },
      { rotate: `${giro.value}deg` },
      { scale: escala.value },
    ],
  }));

  return { estilo };
}

/** "Apagar último toque" ou "Apagar último dígito", com alvo de pelo menos 44 dp. */
export function BotaoApagarPin({
  rotulo,
  ativo,
  onPress,
}: {
  rotulo: string;
  ativo: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: !ativo }}
      disabled={!ativo}
      onPress={onPress}
      style={({ pressed }) => [
        styles.apagar,
        !ativo && styles.apagarInativo,
        pressed && styles.pressionado,
      ]}>
      <Text style={styles.apagarTexto}>{rotulo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  marcadores: { flexDirection: 'row', gap: espaco.md, padding: espaco.sm },
  marcador: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: cores.plum,
    backgroundColor: 'transparent',
  },
  marcadorCheio: { backgroundColor: cores.plum },
  apagar: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: espaco.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  apagarInativo: { opacity: 0.4 },
  apagarTexto: { fontSize: 16, fontWeight: '600', color: cores.plum },
  pressionado: { opacity: 0.8 },
});
