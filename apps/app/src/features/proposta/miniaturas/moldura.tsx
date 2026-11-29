import { createContext, useContext, type PropsWithChildren } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { textos } from '@/textos';
import { cores, espaco, raio } from '@/ui/tema';

export type IdPonto = (typeof textos.proposta.itens)[number]['id'];

/** O que cada prévia recebe: a largura na tela e se os passos estão abertos. */
export type PropsMiniatura = { largura: number; destacar: boolean };

// A prévia é a tela de verdade, montada num celular de 360 × 640 e reduzida
// para a largura pedida. Assim ela usa os mesmos componentes do app.
const LARGURA_TELA = 360;
const ALTURA_TELA = 640;
const BORDA = 3;

const Escala = createContext(1);

/**
 * HU27: moldura de celular com a barra de abas, que mostra em qual aba está a
 * tela. É decorativa: o leitor de tela pula a prévia inteira, porque o texto do
 * ponto diz o mesmo (RNF10), e o toque passa direto para o ponto.
 */
export function Moldura({
  id,
  largura,
  children,
}: PropsWithChildren<{ id: IdPonto; largura: number }>) {
  const escala = largura / LARGURA_TELA;
  return (
    <View
      testID={`miniatura-${id}`}
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.moldura,
        { width: largura + 2 * BORDA, height: ALTURA_TELA * escala + 2 * BORDA },
      ]}>
      <View
        style={[
          styles.tela,
          {
            // Reduz a partir do centro e leva o resultado para o canto de cima.
            transform: [
              { translateX: (-LARGURA_TELA * (1 - escala)) / 2 },
              { translateY: (-ALTURA_TELA * (1 - escala)) / 2 },
              { scale: escala },
            ],
          },
        ]}>
        <Escala.Provider value={escala}>
          <View style={styles.conteudo}>{children}</View>
        </Escala.Provider>
        <BarraDeAbas atual={id} />
      </View>
    </View>
  );
}

function BarraDeAbas({ atual }: { atual: IdPonto }) {
  return (
    <View style={styles.abas}>
      {textos.proposta.itens.map((item) => {
        const ativa = item.id === atual;
        return (
          <View key={item.id} style={styles.aba}>
            <View style={[styles.indicador, ativa && styles.indicadorAtivo]} />
            <Text
              allowFontScaling={false}
              numberOfLines={1}
              style={[styles.abaTexto, ativa && styles.abaTextoAtivo]}>
              {item.aba}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Parte da tela que um passo explica. Com os passos abertos, ganha contorno e o
 * número do passo, que fica do mesmo tamanho em qualquer escala da prévia.
 */
export function Destaque({
  numero,
  visivel,
  style,
  children,
}: PropsWithChildren<{ numero: number; visivel: boolean; style?: StyleProp<ViewStyle> }>) {
  const escala = useContext(Escala);
  const marca = 22 / escala;
  const folga = -4 / escala;
  return (
    <View style={style}>
      {children}
      {visivel && (
        <>
          <View
            style={[
              styles.contorno,
              { borderWidth: 2 / escala, top: folga, right: folga, bottom: folga, left: folga },
            ]}
          />
          <View
            style={[
              styles.marca,
              {
                width: marca,
                height: marca,
                borderRadius: marca / 2,
                top: -marca / 2,
                right: -marca / 4,
              },
            ]}>
            <Text allowFontScaling={false} style={[styles.marcaTexto, { fontSize: 13 / escala }]}>
              {numero}
            </Text>
          </View>
        </>
      )}
    </View>
  );
}

/** Cartão branco como os das telas do app, para agrupar uma parte da prévia. */
export function Cartao({ children }: PropsWithChildren) {
  return <View style={styles.cartao}>{children}</View>;
}

const styles = StyleSheet.create({
  moldura: {
    alignSelf: 'center',
    overflow: 'hidden',
    borderRadius: 18,
    borderWidth: BORDA,
    borderColor: cores.ink,
    backgroundColor: cores.ground,
    pointerEvents: 'none',
  },
  tela: { width: LARGURA_TELA, height: ALTURA_TELA, backgroundColor: cores.ground },
  conteudo: { flex: 1, overflow: 'hidden', padding: espaco.lg, gap: espaco.md },
  abas: {
    flexDirection: 'row',
    height: 56,
    backgroundColor: cores.white,
    borderTopWidth: 1,
    borderTopColor: cores.blush,
  },
  aba: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: espaco.xs },
  indicador: { width: 28, height: 6, borderRadius: 3, backgroundColor: cores.blush },
  indicadorAtivo: { backgroundColor: cores.plum },
  abaTexto: { fontSize: 11, fontWeight: '600', color: cores.inkSoft },
  abaTextoAtivo: { color: cores.plum },
  contorno: { position: 'absolute', borderRadius: raio.campo, borderColor: cores.plum },
  marca: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.plum,
  },
  marcaTexto: { fontWeight: '700', color: cores.white },
  cartao: {
    padding: espaco.md,
    gap: espaco.sm,
    borderRadius: raio.campo,
    backgroundColor: cores.white,
    borderWidth: 1,
    borderColor: cores.blush,
  },
});
