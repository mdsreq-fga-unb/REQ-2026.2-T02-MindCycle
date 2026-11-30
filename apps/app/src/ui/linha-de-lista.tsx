import { StyleSheet, Text, View } from 'react-native';

import { Pressionavel } from './pressionavel';
import { espaco, papeis, tipos } from './tema';

/**
 * Uma linha de um grupo de opções, como em Ajustes: título, detalhe opcional e
 * seta. A destrutiva (excluir conta) vai em `perigo` e sem seta.
 */
export function LinhaDeLista({
  titulo,
  detalhe,
  onPress,
  destrutiva,
}: {
  titulo: string;
  detalhe?: string;
  onPress: () => void;
  destrutiva?: boolean;
}) {
  return (
    <Pressionavel
      accessibilityRole="button"
      accessibilityLabel={titulo}
      escalaPressionado={0.98}
      onPress={onPress}
      style={styles.linha}>
      <View style={styles.textos}>
        <Text style={[tipos.corpo, styles.titulo, destrutiva && styles.destrutiva]}>{titulo}</Text>
        {detalhe ? <Text style={tipos.legenda}>{detalhe}</Text> : null}
      </View>
      {destrutiva ? null : (
        <Text style={styles.seta} aria-hidden>
          ›
        </Text>
      )}
    </Pressionavel>
  );
}

const styles = StyleSheet.create({
  linha: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    paddingVertical: espaco.sm,
  },
  textos: { flex: 1, gap: 2 },
  titulo: { fontWeight: '500' },
  destrutiva: { color: papeis.perigo, fontWeight: '600' },
  seta: { fontSize: 24, lineHeight: 28, color: papeis.textoSuave },
});
