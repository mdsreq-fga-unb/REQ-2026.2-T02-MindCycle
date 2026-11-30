import { StyleSheet, View } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { dataLocal, formatarDataBr, type Tarefa } from '@mindcycle/shared';

import { textos } from '@/textos';
import { Botao, Confirmacao, Texto } from '@/ui/componentes';
import { duracoes } from '@/ui/movimento';
import { Etiqueta } from '@/ui/etiqueta';
import { Pressionavel } from '@/ui/pressionavel';
import { espaco, papeis, raio, sombra, tipos } from '@/ui/tema';
import { dataRelativa } from './data-relativa';
import { FormularioAdiamento } from './formulario-adiamento';

const transicao = LinearTransition.duration(duracoes.layout);

/** HU17. A ordem é a da API; a recomendação do dia (HU13) fica na aba Hoje. */
export function ListaTarefas({
  tarefas,
  hoje,
  fuso,
  concluidas = false,
}: {
  tarefas: Tarefa[];
  hoje: string;
  fuso: string;
  concluidas?: boolean;
}) {
  const [adiando, setAdiando] = useState<string>();
  const [confirmacao, setConfirmacao] = useState<{
    id: string;
    texto: string;
  }>();
  if (tarefas.length === 0) {
    if (concluidas) return <Texto suave>{textos.tarefas.concluidasVazias}</Texto>;
    return (
      <View style={styles.vazio}>
        <Texto accessibilityRole="header" style={styles.destaque}>
          {textos.tarefas.vazio.titulo}
        </Texto>
        <Texto suave>{textos.tarefas.vazio.texto}</Texto>
      </View>
    );
  }
  return (
    <Animated.View style={styles.lista} layout={transicao}>
      {tarefas.map((tarefa) => (
        <Animated.View
          key={tarefa.id}
          style={styles.cartao}
          entering={FadeIn.duration(duracoes.curta)}
          exiting={FadeOut.duration(duracoes.curta)}
          layout={transicao}>
          {/* O cartão inteiro abre o detalhe; o "Adiar" fica fora da área tocável. */}
          <Pressionavel
            accessibilityRole="button"
            accessibilityLabel={textos.tarefas.detalhe.rotuloAbrir(tarefa.titulo)}
            escalaPressionado={0.98}
            onPress={() => router.push({ pathname: '/tarefa-detalhe', params: { id: tarefa.id } })}
            style={styles.tocavel}>
            <Texto style={tipos.cartao}>{tarefa.titulo}</Texto>
            {tarefa.concluidaEm ? (
              <Texto style={tipos.apoio}>
                {textos.tarefas.concluidaEm(
                  formatarDataBr(dataLocal(new Date(tarefa.concluidaEm), fuso)),
                )}
              </Texto>
            ) : (
              <Texto style={tipos.apoio}>
                {textos.tarefas.item.quando(
                  dataRelativa(tarefa.dataPlanejada, hoje),
                  dataRelativa(tarefa.prazo, hoje),
                )}
              </Texto>
            )}
            <View style={styles.etiquetas}>
              <Etiqueta>
                {textos.tarefas.item.prioridade(textos.tarefas.niveis[tarefa.prioridade])}
              </Etiqueta>
              <Etiqueta>{textos.tarefas.item.energia(textos.tarefas.niveis[tarefa.energia])}</Etiqueta>
              {tarefa.duracaoMinutos !== null && (
                <Etiqueta>{textos.tarefas.item.duracao(tarefa.duracaoMinutos)}</Etiqueta>
              )}
            </View>
          </Pressionavel>
          {confirmacao?.id === tarefa.id && <Confirmacao>{confirmacao.texto}</Confirmacao>}
          {!tarefa.concluidaEm &&
            (adiando === tarefa.id ? (
              <FormularioAdiamento
                tarefa={tarefa}
                hoje={hoje}
                aoCancelar={() => setAdiando(undefined)}
                aoConcluir={(atualizada) => {
                  setAdiando((atual) => (atual === tarefa.id ? undefined : atual));
                  setConfirmacao({
                    id: tarefa.id,
                    texto: textos.tarefas.adiamento.confirmado(
                      formatarDataBr(atualizada.dataPlanejada),
                    ),
                  });
                }}
              />
            ) : (
              <View style={styles.acoes}>
                <Botao
                  titulo={textos.tarefas.adiamento.abrir}
                  rotuloAcessivel={textos.tarefas.adiamento.rotuloAbrir(tarefa.titulo)}
                  variante="link"
                  onPress={() => {
                    setConfirmacao(undefined);
                    setAdiando(tarefa.id);
                  }}
                />
              </View>
            ))}
        </Animated.View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  lista: { gap: espaco.sm },
  cartao: {
    padding: espaco.md,
    gap: espaco.sm,
    borderRadius: raio.cartao,
    backgroundColor: papeis.superficie,
    ...sombra.cartao,
  },
  tocavel: { gap: espaco.xs },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.xs, marginTop: espaco.xs },
  // A área de toque do link (44) continua; só a sobra vertical entra no padding do cartão.
  acoes: { flexDirection: 'row', justifyContent: 'flex-end', marginVertical: -espaco.sm },
  destaque: tipos.cartao,
  vazio: {
    gap: espaco.sm,
    padding: espaco.md,
    borderRadius: raio.cartao,
    backgroundColor: papeis.superficieSuave,
  },
});
