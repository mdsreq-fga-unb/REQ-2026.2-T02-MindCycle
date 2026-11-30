import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { textos } from '@/textos';
import { Texto } from '@/ui/componentes';
import { cores, espaco, raio } from '@/ui/tema';

import { miniaturas } from './miniaturas';

const t = textos.proposta;

type Item = (typeof t.itens)[number];

// Larguras da prévia: pequena ao lado do texto e grande quando os passos abrem.
const PREVIA_RECOLHIDA = 96;
const PREVIA_ABERTA = 220;

/**
 * HU27: um ponto da apresentação, com a prévia da tela que ele explica. O toque
 * abre os passos de uso e amplia a prévia, com cada passo numerado sobre ela.
 * O leitor de tela lê o ponto como um botão que diz se está aberto (RNF10).
 */
export function PontoProposta({ item }: { item: Item }) {
  const [aberto, setAberto] = useState(false);
  const { fontScale } = useWindowDimensions();
  // Com a fonte ampliada, o texto ganha a largura toda e a prévia vai para cima.
  const empilhado = fontScale >= 1.3;
  const Miniatura = miniaturas[item.id];
  const opacidade = useSurgir(aberto);

  return (
    <View style={styles.cartao}>
      <View>
        {/* O que se vê do ponto. O leitor de tela recebe o mesmo texto pelo botão
            logo abaixo, então esta parte fica fora da leitura. */}
        <View
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.cabecalho, empilhado && styles.empilhado]}>
          {!aberto && <Miniatura largura={PREVIA_RECOLHIDA} destacar={false} />}
          <View style={styles.textos}>
            <Text style={styles.aba}>{t.onde(item.aba)}</Text>
            <Texto style={styles.titulo}>{item.titulo}</Texto>
            <Texto suave>{item.texto}</Texto>
            <View style={styles.acao}>
              <Text style={styles.acaoTexto}>{aberto ? t.fechar : t.abrir}</Text>
              <Seta aberto={aberto} />
            </View>
          </View>
        </View>
        {/* O botão cobre o cabeçalho inteiro. Fica por cima, e não em volta, porque
            a prévia usa os botões reais do app e um botão não pode conter outro. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.rotuloPonto(item)}
          accessibilityHint={t.dicaPonto}
          accessibilityState={{ expanded: aberto }}
          onPress={() => setAberto((valor) => !valor)}
          style={({ pressed }) => [StyleSheet.absoluteFill, pressed && styles.pressionado]}
        />
      </View>

      {aberto && (
        <Animated.View style={[styles.detalhe, { opacity: opacidade }]}>
          <Miniatura largura={PREVIA_ABERTA} destacar />
          <View style={styles.passos}>
            {item.passos.map((passo, i) => (
              <View key={passo} style={styles.passo}>
                <View style={styles.numero}>
                  <Text maxFontSizeMultiplier={1.5} style={styles.numeroTexto}>
                    {i + 1}
                  </Text>
                </View>
                <Texto style={styles.passoTexto}>{passo}</Texto>
              </View>
            ))}
          </View>
        </Animated.View>
      )}
    </View>
  );
}

/** Seta que aponta para baixo fechado e para cima aberto. Decorativa. */
function Seta({ aberto }: { aberto: boolean }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" aria-hidden>
      <Path
        d={aberto ? 'M3 10l5-5 5 5' : 'M3 6l5 5 5-5'}
        stroke={cores.plum}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/**
 * Os passos surgem num esmaecer curto. Com "reduzir movimento" ligado no
 * aparelho, aparecem de uma vez.
 */
function useSurgir(aberto: boolean) {
  const [opacidade] = useState(() => new Animated.Value(1));
  const reduzir = useReduzirMovimento();

  useEffect(() => {
    if (!aberto || reduzir) {
      opacidade.setValue(1);
      return;
    }
    opacidade.setValue(0);
    const animacao = Animated.timing(opacidade, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    });
    animacao.start();
    return () => animacao.stop();
  }, [aberto, reduzir, opacidade]);

  return opacidade;
}

function useReduzirMovimento() {
  // Até a resposta do aparelho chegar, sem animação.
  const [reduzir, setReduzir] = useState(true);
  useEffect(() => {
    let ativo = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((valor) => ativo && setReduzir(valor))
      .catch(() => {});
    const inscricao = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduzir);
    return () => {
      ativo = false;
      inscricao.remove();
    };
  }, []);
  return reduzir;
}

const styles = StyleSheet.create({
  cartao: {
    borderRadius: raio.cartao,
    backgroundColor: cores.white,
    borderWidth: 1,
    borderColor: cores.blush,
    overflow: 'hidden',
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espaco.md,
    padding: espaco.md,
  },
  empilhado: { flexDirection: 'column', alignItems: 'stretch' },
  // Um véu claro sobre o cabeçalho enquanto o dedo está nele.
  pressionado: { backgroundColor: cores.blush, opacity: 0.5 },
  textos: { flex: 1, gap: espaco.xs },
  aba: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    color: cores.plum,
  },
  titulo: { fontSize: 18, lineHeight: 26, fontWeight: '700' },
  acao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.xs,
    paddingTop: espaco.xs,
  },
  acaoTexto: { fontSize: 16, lineHeight: 24, fontWeight: '600', color: cores.plum },
  detalhe: {
    gap: espaco.md,
    paddingHorizontal: espaco.md,
    paddingBottom: espaco.lg,
  },
  passos: { gap: espaco.md },
  passo: { flexDirection: 'row', alignItems: 'flex-start', gap: espaco.sm },
  numero: {
    minWidth: 28,
    height: 28,
    paddingHorizontal: espaco.xs,
    borderRadius: 14,
    backgroundColor: cores.plum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numeroTexto: { fontSize: 14, fontWeight: '700', color: cores.white },
  passoTexto: { flex: 1 },
});
