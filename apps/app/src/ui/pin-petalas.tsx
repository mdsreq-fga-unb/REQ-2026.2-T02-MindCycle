import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { PIN_PETALAS, PIN_TOQUES, type Pin } from '@mindcycle/shared';

import { textos } from '@/textos';

import {
  BotaoApagarPin,
  MarcadoresPin,
  useRetornoPin,
  useSequenciaPin,
  type RetornoPin,
} from './pin-comum';
import { duracoes, useMovimentoReduzido } from './movimento';
import { Pressionavel } from './pressionavel';
import { cores, espaco } from './tema';

// RNF09: o PIN é a sequência de toques em pétalas de uma flor.
// Cada pétala é uma View arredondada, rotacionada em volta do centro da flor.
// Medidas de projeto, em dp, para uma flor de 300; tudo escala com a largura.
const TAMANHO_BASE = 300;
const LARGURA_PETALA = 60;
const COMPRIMENTO_PETALA = 100;
// Distância do centro da flor ao centro da pétala: com ela, as pontas de
// dentro de pétalas vizinhas não se encostam.
const RAIO_PETALA = 92;
const MIOLO = 44;

// Pétala 1 no topo, seguindo no sentido horário.
const petalas = [
  { fundo: cores.rose, borda: cores.white },
  { fundo: cores.lilac, borda: cores.white },
  { fundo: cores.coral, borda: cores.white },
  { fundo: cores.roseDeep, borda: cores.white },
  { fundo: cores.plum, borda: cores.white },
  { fundo: cores.white, borda: cores.plum },
] as const;

type Props = {
  /** Chamada no 4º toque, com a sequência de pétalas de 1 a 6. */
  aoCompletar: (pin: Pin) => void;
  /** Ignora toques, por exemplo enquanto o servidor confere o PIN. */
  desabilitado?: boolean;
  /** Resultado da conferência: no erro a flor balança, no acerto ela gira e encolhe. */
  retorno?: RetornoPin;
  /** Chamada ao fim da animação de acerto. */
  aoTerminarAcerto?: () => void;
};

export function PinPetalas({ aoCompletar, desabilitado, retorno, aoTerminarAcerto }: Props) {
  const { width } = useWindowDimensions();
  const tamanho = Math.min(TAMANHO_BASE, width - 2 * espaco.lg);
  const escala = tamanho / TAMANHO_BASE;

  // Depois de um acerto, as pétalas ignoram toques enquanto a flor gira.
  const acerto = retorno?.tipo === 'acerto';
  const { toques, adicionar, apagarUltimo, zerar, podeApagar } = useSequenciaPin(
    PIN_TOQUES,
    aoCompletar,
    desabilitado || acerto,
  );
  const { estilo } = useRetornoPin({ retorno, aoTerminarAcerto, zerar, girar: true });

  return (
    <View style={styles.bloco}>
      <MarcadoresPin toques={toques} total={PIN_TOQUES} />

      <Animated.View
        accessibilityLabel={textos.pin.petalas.flor}
        style={[{ width: tamanho, height: tamanho }, estilo]}>
        {petalas.map(({ fundo, borda }, i) => {
          const angulo = (i * 360) / PIN_PETALAS;
          const radianos = (angulo * Math.PI) / 180;
          const largura = LARGURA_PETALA * escala;
          const comprimento = COMPRIMENTO_PETALA * escala;
          const raio = RAIO_PETALA * escala;
          return (
            <Petala
              key={i}
              rotulo={textos.pin.petalas.petala(i + 1)}
              desabilitado={desabilitado}
              onPress={() => adicionar(i + 1)}
              fundo={fundo}
              borda={borda}
              largura={largura}
              comprimento={comprimento}
              angulo={angulo}
              left={tamanho / 2 + raio * Math.sin(radianos) - largura / 2}
              top={tamanho / 2 - raio * Math.cos(radianos) - comprimento / 2}
            />
          );
        })}
        <View
          pointerEvents="none"
          style={[
            styles.miolo,
            {
              width: MIOLO * escala,
              height: MIOLO * escala,
              borderRadius: (MIOLO * escala) / 2,
              left: tamanho / 2 - (MIOLO * escala) / 2,
              top: tamanho / 2 - (MIOLO * escala) / 2,
            },
          ]}
        />
      </Animated.View>

      <BotaoApagarPin
        rotulo={textos.pin.petalas.apagar}
        ativo={podeApagar}
        onPress={apagarUltimo}
      />
    </View>
  );
}

// Uma pétala: a rotação fica numa View fixa por fora, para a escala do toque
// (encolhe para 0.86 e volta com mola) não apagar a rotação. Ao soltar, um brilho rápido.
function Petala({
  rotulo,
  desabilitado,
  onPress,
  fundo,
  borda,
  largura,
  comprimento,
  angulo,
  left,
  top,
}: {
  rotulo: string;
  desabilitado?: boolean;
  onPress: () => void;
  fundo: string;
  borda: string;
  largura: number;
  comprimento: number;
  angulo: number;
  left: number;
  top: number;
}) {
  const reduzido = useMovimentoReduzido();
  const brilho = useSharedValue(0);
  const estiloBrilho = useAnimatedStyle(() => ({ opacity: brilho.value }));
  const formato = { borderRadius: largura / 2 };
  return (
    <View
      style={[
        styles.petala,
        {
          width: largura,
          height: comprimento,
          left,
          top,
          opacity: desabilitado ? 0.6 : 1,
          transform: [{ rotate: `${angulo}deg` }],
        },
      ]}>
      <Pressionavel
        accessibilityRole="button"
        accessibilityLabel={rotulo}
        accessibilityState={{ disabled: desabilitado }}
        disabled={desabilitado}
        onPress={onPress}
        onPressOut={() => {
          if (!reduzido) {
            brilho.set(withSequence(
              withTiming(0.55, { duration: duracoes.toque }),
              withTiming(0, { duration: duracoes.curta }),
            ));
          }
        }}
        escalaPressionado={0.86}
        style={[styles.petalaCorpo, formato, { backgroundColor: fundo, borderColor: borda }]}>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, formato, styles.brilho, estiloBrilho]}
        />
      </Pressionavel>
    </View>
  );
}

const styles = StyleSheet.create({
  bloco: { alignItems: 'center', gap: espaco.lg },
  petala: { position: 'absolute' },
  petalaCorpo: { flex: 1, borderWidth: 2 },
  brilho: { backgroundColor: cores.white },
  miolo: { position: 'absolute', backgroundColor: cores.blush },
});
