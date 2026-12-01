import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { ListaTarefas } from '@/features/tarefas/lista-tarefas';
import { useTarefas } from '@/features/tarefas/consulta';
import { useSessao } from '@/sessao/sessao';
import { useCorDaFaseHoje } from '@/features/ciclo/cor-da-fase';
import { textos } from '@/textos';
import { useAtualizarTela } from '@/ui/atualizar-tela';
import { Aviso, Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { molaSuave, useMovimentoReduzido } from '@/ui/movimento';
import { cores, espaco, raio, tipos } from '@/ui/tema';

// HU16 a HU20: o detalhe edita/exclui/conclui; a lista mantém o adiamento.
export default function Tarefas() {
  const corDaFase = useCorDaFaseHoje();
  const atualizar = useAtualizarTela();
  const [concluidas, setConcluidas] = useState(false);
  const tarefas = useTarefas(concluidas);
  const { conta } = useSessao();
  const reduzido = useMovimentoReduzido();
  const { fontScale } = useWindowDimensions();
  const empilharAbas = fontScale >= 1.6;
  const [largura, setLargura] = useState(0);
  const deslocamento = useSharedValue(0);
  useEffect(() => {
    const destino = concluidas ? (largura - espaco.xs) / 2 : 0;
    deslocamento.set(reduzido ? destino : withSpring(destino, molaSuave));
  }, [concluidas, largura, reduzido, deslocamento]);
  const estiloMoldura = useAnimatedStyle(() => ({
    transform: [{ translateX: deslocamento.get() }],
  }));

  return (
    <Tela naAba aoAtualizar={atualizar} fundo="mare" corDaFase={corDaFase}>
      <Titulo>{textos.tarefas.titulo}</Titulo>
      <Botao
        titulo={textos.tarefas.novaTarefa}
        icone={
          <SymbolView
            name={{ ios: 'plus', android: 'add', web: 'add' }}
            size={22}
            tintColor={cores.ink}
          />
        }
        onPress={() => router.push('/tarefa-nova')}
      />
      <View
        testID="modos-tarefas"
        accessibilityRole="radiogroup"
        style={[styles.abas, empilharAbas && styles.abasEmpilhadas]}
        onLayout={(e) => setLargura(e.nativeEvent.layout.width)}
      >
        {[false, true].map((valor) => (
          <Pressable
            key={String(valor)}
            accessibilityRole="radio"
            accessibilityState={{ checked: concluidas === valor }}
            onPress={() => setConcluidas(valor)}
            style={[
              styles.aba,
              empilharAbas && styles.abaEmpilhada,
              concluidas === valor && styles.selecionada,
              empilharAbas && concluidas === valor && styles.selecionadaEmpilhada,
            ]}
          >
            <Texto
              style={[styles.rotuloAba, concluidas === valor && styles.rotuloSelecionado]}
            >
              {valor ? textos.tarefas.concluidas : textos.tarefas.abertas}
            </Texto>
          </Pressable>
        ))}
        {/* A moldura da opção marcada desliza até a tocada; o preenchimento muda na hora. */}
        {largura > 0 && !empilharAbas && (
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.moldura,
              { width: (largura - espaco.xs * 3) / 2 },
              estiloMoldura,
            ]}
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
  abas: {
    flexDirection: 'row',
    gap: espaco.xs,
    padding: espaco.xs,
    backgroundColor: cores.white,
    borderRadius: raio.campo + espaco.xs,
  },
  aba: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: espaco.sm,
    paddingVertical: espaco.sm,
    borderRadius: raio.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selecionada: { backgroundColor: cores.rose },
  abasEmpilhadas: { flexDirection: 'column' },
  abaEmpilhada: {
    flex: 0,
    flexBasis: 'auto',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selecionadaEmpilhada: { borderColor: cores.plum },
  rotuloAba: { ...tipos.apoio, textAlign: 'center' },
  rotuloSelecionado: { color: cores.ink, fontWeight: '600' },
  moldura: {
    position: 'absolute',
    top: espaco.xs,
    bottom: espaco.xs,
    left: espaco.xs,
    borderWidth: 1,
    borderColor: cores.plum,
    borderRadius: raio.campo,
  },
});
