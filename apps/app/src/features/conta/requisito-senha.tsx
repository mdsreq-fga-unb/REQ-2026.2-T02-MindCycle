import { StyleSheet, Text, View } from 'react-native';
import { SENHA_MINIMO } from '@mindcycle/shared';

import { textos } from '@/textos';
import { cores, espaco, papeis } from '@/ui/tema';

const t = textos.cadastro.requisito;

/**
 * HU25: o tamanho mínimo da senha, embaixo do campo, enquanto a pessoa digita.
 * A bolinha vira um ✓ ao chegar no mínimo; o texto também muda, para a cor não
 * ser a única pista.
 */
export function RequisitoSenha({ senha }: { senha: string }) {
  const faltam = SENHA_MINIMO - senha.length;
  const cumprido = faltam <= 0;
  return (
    <View
      style={styles.linha}
      accessible
      accessibilityLabel={cumprido ? t.lidoCumprido : t.faltam(faltam)}>
      <View style={[styles.bolinha, cumprido && styles.bolinhaCumprida]}>
        {cumprido ? <Text style={styles.check}>✓</Text> : null}
      </View>
      <Text style={[styles.texto, cumprido && styles.textoCumprido]}>
        {cumprido ? t.cumprido : t.faltam(faltam)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  bolinha: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: papeis.textoSuave,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bolinhaCumprida: { backgroundColor: cores.plum, borderColor: cores.plum },
  check: { color: cores.white, fontSize: 12, lineHeight: 14, fontWeight: '700' },
  texto: { fontSize: 14, lineHeight: 20, color: papeis.textoSuave },
  textoCumprido: { color: cores.ink },
});
