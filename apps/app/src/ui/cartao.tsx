import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Pressionavel } from './pressionavel';
import { espaco, papeis, raio, sombra, tipos } from './tema';

/**
 * Superfície que agrupa um bloco da tela. Com `onPress`, o cartão inteiro é um
 * botão (como o item de tarefa); sem ele, é só um agrupamento.
 */
export function Cartao({
  titulo,
  onPress,
  rotuloAcessivel,
  suave,
  style,
  children,
}: PropsWithChildren<{
  titulo?: string;
  onPress?: () => void;
  /** Nome lido pelo leitor de tela quando o cartão é tocável. */
  rotuloAcessivel?: string;
  /** Fundo blush, sem sombra: para blocos de apoio, como a mensagem do dia. */
  suave?: boolean;
  style?: StyleProp<ViewStyle>;
}>) {
  const estilo = [styles.cartao, suave ? styles.suave : sombra.cartao, style];
  const conteudo = (
    <>
      {titulo ? (
        <Text accessibilityRole="header" style={tipos.cartao}>
          {titulo}
        </Text>
      ) : null}
      {children}
    </>
  );
  if (onPress) {
    return (
      <Pressionavel
        accessibilityRole="button"
        accessibilityLabel={rotuloAcessivel}
        escalaPressionado={0.98}
        onPress={onPress}
        style={estilo}>
        {conteudo}
      </Pressionavel>
    );
  }
  return <View style={estilo}>{conteudo}</View>;
}

const styles = StyleSheet.create({
  cartao: {
    gap: espaco.sm,
    padding: espaco.md,
    borderRadius: raio.cartao,
    backgroundColor: papeis.superficie,
  },
  suave: { backgroundColor: papeis.superficieSuave },
});
