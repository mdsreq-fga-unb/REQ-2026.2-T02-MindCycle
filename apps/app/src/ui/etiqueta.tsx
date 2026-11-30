import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { espaco, papeis, raio, tipos } from './tema';

/**
 * Rótulo pequeno e não clicável, para dados de um item (prioridade, energia,
 * duração). `fundo` aceita a cor suave de uma fase; o texto fica em ink (AA).
 */
export function Etiqueta({ fundo = papeis.superficieSuave, children }: PropsWithChildren<{ fundo?: string }>) {
  return (
    <View style={[styles.etiqueta, { backgroundColor: fundo }]}>
      <Text style={[tipos.legenda, styles.texto]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: {
    alignSelf: 'flex-start',
    paddingHorizontal: espaco.sm,
    paddingVertical: 2,
    borderRadius: raio.botao,
  },
  texto: { color: papeis.texto, fontWeight: '600' },
});
