import { StyleSheet, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { textos } from '@/textos';
import { Confirmacao, Texto } from '@/ui/componentes';
import { duracoes, useMovimentoReduzido } from '@/ui/movimento';
import { espaco, papeis, tipos } from '@/ui/tema';

/** Só aparece depois da confirmação da API, não ao abrir uma tarefa já concluída. */
export function FeedbackConclusao() {
  const reduzir = useMovimentoReduzido();
  return (
    <Animated.View
      testID="feedback-conclusao"
      entering={reduzir ? undefined : FadeIn.duration(duracoes.curta)}
      style={styles.faixa}
    >
      <Animated.View
        entering={reduzir ? undefined : ZoomIn.duration(duracoes.media)}
        aria-hidden
      >
        <SymbolView
          name={{ ios: 'checkmark.circle.fill', android: 'check_circle', web: 'check_circle' }}
          size={40}
          tintColor={papeis.acentoTexto}
        />
      </Animated.View>
      <View style={styles.textos}>
        <Texto style={tipos.cartao}>{textos.tarefas.detalhe.celebracao}</Texto>
        <Confirmacao>{textos.tarefas.detalhe.concluida}</Confirmacao>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  faixa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.md,
    padding: espaco.md,
    backgroundColor: papeis.superficieSuave,
  },
  textos: { flex: 1, gap: espaco.xs },
});
