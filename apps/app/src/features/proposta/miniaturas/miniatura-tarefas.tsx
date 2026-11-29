import { StyleSheet, View } from 'react-native';

import { textos } from '@/textos';
import { Botao, Texto, Titulo } from '@/ui/componentes';
import { cores, espaco, raio } from '@/ui/tema';

import { Cartao, Destaque, Moldura, type PropsMiniatura } from './moldura';

const t = textos.tarefas;
const nada = () => {};

/** Aba Tarefas: nova tarefa, a lista das concluídas e adiar sem atraso. */
export function MiniaturaTarefas({ largura, destacar }: PropsMiniatura) {
  return (
    <Moldura id="tarefas" largura={largura}>
      <Titulo>{t.titulo}</Titulo>
      <Destaque numero={1} visivel={destacar}>
        <Botao titulo={t.novaTarefa} onPress={nada} />
      </Destaque>
      <Destaque numero={2} visivel={destacar}>
        <View style={styles.abas}>
          <View style={[styles.aba, styles.selecionada]}>
            <Texto>{t.abertas}</Texto>
          </View>
          <View style={styles.aba}>
            <Texto>{t.concluidas}</Texto>
          </View>
        </View>
      </Destaque>
      {textos.proposta.exemplos.tarefas.map((tarefa, i) => (
        <Destaque key={tarefa.titulo} numero={3} visivel={destacar && i === 0}>
          <Cartao>
            <Texto style={styles.negrito}>{tarefa.titulo}</Texto>
            <Texto suave>{tarefa.detalhe}</Texto>
            <View style={styles.acoes}>
              <Botao titulo={t.adiamento.abrir} variante="link" onPress={nada} />
              <Botao titulo={t.detalhe.abrir} variante="link" onPress={nada} />
            </View>
          </Cartao>
        </Destaque>
      ))}
    </Moldura>
  );
}

// As mesmas abas "Em aberto" e "Concluídas" da tela de tarefas.
const styles = StyleSheet.create({
  negrito: { fontWeight: '700' },
  abas: { flexDirection: 'row', gap: espaco.xs },
  aba: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderColor: cores.blush,
    borderRadius: raio.campo,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.white,
  },
  selecionada: { borderWidth: 2, borderColor: cores.plum, backgroundColor: cores.blush },
  acoes: { flexDirection: 'row', justifyContent: 'space-between' },
});
