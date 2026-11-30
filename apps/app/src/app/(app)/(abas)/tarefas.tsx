import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Pressable, StyleSheet, View } from 'react-native';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { ListaTarefas } from '@/features/tarefas/lista-tarefas';
import { useTarefas } from '@/features/tarefas/consulta';
import { useSessao } from '@/sessao/sessao';
import { useCorDaFaseHoje } from '@/features/ciclo/cor-da-fase';
import { textos } from '@/textos';
import { useAtualizarTela } from '@/ui/atualizar-tela';
import { Aviso, Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { molaSuave, useMovimentoReduzido } from '@/ui/movimento';
import { cores, espaco, raio } from '@/ui/tema';

// HU16 a HU20: o detalhe edita/exclui/conclui; a lista mantém o adiamento.
export default function Tarefas() {
  const corDaFase = useCorDaFaseHoje();
  const atualizar = useAtualizarTela();
  const [concluidas, setConcluidas] = useState(false);
  const tarefas = useTarefas(concluidas);
  const { conta } = useSessao();
  const reduzido = useMovimentoReduzido();
  const [largura, setLargura] = useState(0);
  const deslocamento = useSharedValue(0);
  useEffect(() => {
    const destino = concluidas ? (largura + espaco.xs) / 2 : 0;
    deslocamento.set(reduzido ? destino : withSpring(destino, molaSuave));
  }, [concluidas, largura, reduzido, deslocamento]);
  const estiloMoldura = useAnimatedStyle(() => ({
    transform: [{ translateX: deslocamento.get() }],
  }));

  return (
    <Tela naAba aoAtualizar={atualizar} fundo="mare" corDaFase={corDaFase}>
      <Titulo>{textos.tarefas.titulo}</Titulo>
      <Botao titulo={textos.tarefas.novaTarefa} onPress={() => router.push('/tarefa-nova')} />
      <View
        accessibilityRole="radiogroup"
        style={styles.abas}
        onLayout={(e) => setLargura(e.nativeEvent.layout.width)}>
        {[false, true].map((valor) => (
          <Pressable
            key={String(valor)}
            accessibilityRole="radio"
            accessibilityState={{ checked: concluidas === valor }}
            onPress={() => setConcluidas(valor)}
            style={[styles.aba, concluidas === valor && styles.selecionada]}
          >
            <Texto>{valor ? textos.tarefas.concluidas : textos.tarefas.abertas}</Texto>
          </Pressable>
        ))}
        {/* A moldura da opção marcada desliza até a tocada; o preenchimento muda na hora. */}
        {largura > 0 && (
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[styles.moldura, { width: (largura - espaco.xs) / 2 }, estiloMoldura]}
          />
        )}
      </View>
      {tarefas.isPending && <Texto suave>{textos.tarefas.carregando}</Texto>}
      {tarefas.isError && (
        <View style={{ gap: espaco.sm }}>
          <Aviso>{mensagemDeErro(tarefas.error)}</Aviso>
          <Botao
            titulo={textos.conexao.tentarDeNovo}
            variante="link"
            onPress={() => void tarefas.refetch()}
          />
        </View>
      )}
      {tarefas.data && conta && (
        <ListaTarefas
          key={String(concluidas)}
          tarefas={tarefas.data}
          hoje={conta.hoje}
          fuso={conta.fuso}
          concluidas={concluidas}
        />
      )}
    </Tela>
  );
}

const styles = StyleSheet.create({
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
  selecionada: { backgroundColor: cores.blush },
  moldura: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderWidth: 2,
    borderColor: cores.plum,
    borderRadius: raio.campo,
  },
});
