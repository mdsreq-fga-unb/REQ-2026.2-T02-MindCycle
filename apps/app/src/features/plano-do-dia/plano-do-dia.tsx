import { router } from 'expo-router';
import { useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import {
  formatarDataBr,
  type RecomendacaoReajustada,
  type Tarefa,
  type TarefaRecomendada,
} from '@mindcycle/shared';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { FormularioAdiamento } from '@/features/tarefas/formulario-adiamento';
import { textos } from '@/textos';
import { Aviso, Botao, Confirmacao, Texto } from '@/ui/componentes';
import { Etiqueta } from '@/ui/etiqueta';
import { dataRelativa } from '@/features/tarefas/data-relativa';
import { duracoes } from '@/ui/movimento';
import { cores, espaco, papeis, raio, sombra, tipos } from '@/ui/tema';

import { useDesfazerReajuste, useRecomendacaoDoDia } from './consulta';
import {
  avisoDoDesfazer,
  CabecalhoDasMovidas,
  CartaoDaMovida,
  estiloCartaoMovida,
} from './tarefas-movidas';

const transicao = LinearTransition.duration(duracoes.layout);

/**
 * HU13: as tarefas do dia na ordem que a API calcula. Tarefa urgente acima da
 * disposição mostra, sem cobrança, que pode ser adiada (HU18). HU15: a lista já
 * vem reajustada pela disposição, com as que ficaram para amanhã logo abaixo.
 */
export function PlanoDoDia() {
  const recomendacao = useRecomendacaoDoDia();

  return (
    <View style={styles.secao}>
      <Texto accessibilityRole="header" style={styles.titulo}>
        {textos.hoje.plano.titulo}
      </Texto>
      {recomendacao.isPending && <Texto suave>{textos.hoje.plano.carregando}</Texto>}
      {recomendacao.isError && (
        <View style={{ gap: espaco.sm }}>
          <Aviso>{mensagemDeErro(recomendacao.error)}</Aviso>
          <Botao
            titulo={textos.conexao.tentarDeNovo}
            variante="link"
            onPress={() => void recomendacao.refetch()}
          />
        </View>
      )}
      {recomendacao.data && <ListaDoDia recomendacao={recomendacao.data} />}
    </View>
  );
}

/** A lista em si, separada da busca para o teste de tela (plano-do-dia.spec.tsx). */
export function ListaDoDia({ recomendacao }: { recomendacao: RecomendacaoReajustada }) {
  const [adiando, setAdiando] = useState<string>();
  const [confirmacao, setConfirmacao] = useState<string>();
  // HU15. O pedido mora aqui, e não na seção das movidas: trazer a última de
  // volta esvazia a seção, e a confirmação ou o aviso ainda precisam aparecer.
  const desfazer = useDesfazerReajuste();
  // A mensagem vale para o plano em que foi dada: um novo registro de
  // disposição ou a virada do dia a apagam.
  const momento = `${recomendacao.hoje}|${recomendacao.disposicao}`;
  const [retorno, setRetorno] = useState<{
    texto: string;
    falhou: boolean;
    momento: string;
  }>();
  const mensagem = retorno?.momento === momento ? retorno : undefined;

  function trazer(tarefa: Tarefa) {
    setRetorno(undefined);
    const avisar = (texto: string, falhou: boolean) => {
      setRetorno({ texto, falhou, momento });
      // A região viva da Confirmacao e o alerta do Aviso só falam no Android.
      AccessibilityInfo.announceForAccessibility(texto);
    };
    desfazer.mutate(tarefa.id, {
      onSuccess: () => avisar(textos.reajuste.trazida(tarefa.titulo), false),
      onError: (erro) => avisar(avisoDoDesfazer(tarefa.titulo, erro), true),
    });
  }

  // Se a lista foi refeita e a tarefa em adiamento saiu dela ou perdeu o aviso
  // (um novo registro de disposição, por exemplo), o formulário fecha.
  const aberta = recomendacao.tarefas.find((t) => t.id === adiando);
  if (adiando !== undefined && !aberta?.avisoAdiamento) {
    setAdiando(undefined);
  }

  const itens = [
    ...recomendacao.tarefas.map((tarefa, indice) => (
      <Animated.View key={tarefa.id} style={styles.cartao} layout={transicao}>
        <ItemDoDia
          tarefa={tarefa}
          numero={indice + 1}
          hoje={recomendacao.hoje}
          adiando={adiando === tarefa.id}
          aoAbrirAdiamento={() => {
            setConfirmacao(undefined);
            setAdiando(tarefa.id);
          }}
          aoFecharAdiamento={() => setAdiando(undefined)}
          aoAdiar={(data) => {
            setAdiando((atual) => (atual === tarefa.id ? undefined : atual));
            setConfirmacao(textos.tarefas.adiamento.confirmado(formatarDataBr(data)));
          }}
        />
      </Animated.View>
    )),
    mensagem?.falhou ? (
      <Aviso key="mensagem-aviso">{mensagem.texto}</Aviso>
    ) : (
      <Confirmacao key="mensagem-confirmacao">{mensagem?.texto}</Confirmacao>
    ),
    ...(recomendacao.movidas.length > 0
      ? [
          <Animated.View key="movidas-cabecalho" style={styles.cabecalhoMovidas}>
            <CabecalhoDasMovidas />
          </Animated.View>,
        ]
      : []),
    ...recomendacao.movidas.map((tarefa) => (
      <Animated.View key={tarefa.id} style={estiloCartaoMovida} layout={transicao}>
        <CartaoDaMovida
          tarefa={tarefa}
          trazendo={desfazer.isPending ? desfazer.variables : undefined}
          aoTrazer={trazer}
        />
      </Animated.View>
    )),
  ];

  return (
    <>
      <Confirmacao>{confirmacao}</Confirmacao>
      {recomendacao.tarefas.length === 0 && recomendacao.movidas.length === 0 ? (
        <View style={styles.vazio}>
          <Texto style={styles.destaque}>{textos.hoje.plano.vazio.titulo}</Texto>
          <Texto suave>{textos.hoje.plano.vazio.texto}</Texto>
          <Botao
            titulo={textos.tarefas.novaTarefa}
            variante="link"
            onPress={() => router.push('/tarefa-nova')}
          />
        </View>
      ) : (
        <>
          <Texto suave>{textos.hoje.plano.subtitulo}</Texto>
          <Texto suave>
            {recomendacao.disposicaoAssumida
              ? textos.hoje.plano.disposicaoAssumida
              : recomendacao.disposicaoPorSobrecarga
              ? textos.sobrecarga.disposicaoConsiderada
              : textos.hoje.plano.disposicao(
                  textos.checkin.disposicao.niveis[recomendacao.disposicao],
                )}
          </Texto>
          {recomendacao.tarefas.length === 0 && (
            <Texto suave>{textos.reajuste.diaLivre}</Texto>
          )}
          {/*
            As tarefas de hoje e as movidas ficam num único array de filhos sob o
            mesmo pai, cada uma com a sua key: assim a que passa de uma seção
            para a outra desliza até o novo lugar em vez de sumir e reaparecer.
            A lista já está na tela quando os dados chegam; a transição só roda
            quando ela muda.
          */}
          <Animated.View style={styles.lista} layout={transicao}>
            {itens}
          </Animated.View>
        </>
      )}
    </>
  );
}

function ItemDoDia({
  tarefa,
  numero,
  hoje,
  adiando,
  aoAbrirAdiamento,
  aoFecharAdiamento,
  aoAdiar,
}: {
  tarefa: TarefaRecomendada;
  numero: number;
  hoje: string;
  adiando: boolean;
  aoAbrirAdiamento: () => void;
  aoFecharAdiamento: () => void;
  aoAdiar: (dataPlanejada: string) => void;
}) {
  return (
    <>
      <View
        style={styles.cabecalho}
        accessible
        accessibilityLabel={textos.hoje.plano.rotuloItem(numero, tarefa.titulo)}>
        <Texto style={styles.posicao}>{textos.hoje.plano.posicao(numero)}</Texto>
        <Texto style={[styles.destaque, styles.tituloItem]}>{tarefa.titulo}</Texto>
      </View>
      <Texto style={tipos.apoio}>{textos.tarefas.item.prazo(dataRelativa(tarefa.prazo, hoje))}</Texto>
      <View style={styles.etiquetas}>
        <Etiqueta>{textos.tarefas.item.prioridade(textos.tarefas.niveis[tarefa.prioridade])}</Etiqueta>
        <Etiqueta>{textos.tarefas.item.energia(textos.tarefas.niveis[tarefa.energia])}</Etiqueta>
        {tarefa.duracaoMinutos !== null && (
          <Etiqueta>{textos.tarefas.item.duracao(tarefa.duracaoMinutos)}</Etiqueta>
        )}
      </View>
      {tarefa.avisoAdiamento && (
        <>
          <Texto style={styles.aviso}>{textos.hoje.plano.avisoAdiamento}</Texto>
          {adiando ? (
            <FormularioAdiamento
              tarefa={tarefa}
              hoje={hoje}
              aoCancelar={aoFecharAdiamento}
              aoConcluir={(atualizada) => aoAdiar(atualizada.dataPlanejada)}
            />
          ) : (
            <Botao
              titulo={textos.tarefas.adiamento.abrir}
              rotuloAcessivel={textos.tarefas.adiamento.rotuloAbrir(tarefa.titulo)}
              variante="link"
              onPress={aoAbrirAdiamento}
            />
          )}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  secao: { gap: espaco.sm },
  titulo: tipos.secao,
  lista: { gap: espaco.sm },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.xs, marginTop: espaco.xs },
  cabecalhoMovidas: { gap: espaco.sm },
  cartao: {
    padding: espaco.md,
    gap: espaco.xs,
    borderRadius: raio.cartao,
    backgroundColor: papeis.superficie,
    ...sombra.cartao,
  },
  cabecalho: { flexDirection: 'row', gap: espaco.sm, alignItems: 'baseline' },
  posicao: { ...tipos.cartao, color: papeis.acentoTexto },
  tituloItem: { flex: 1 },
  destaque: tipos.cartao,
  // Em plum, como a confirmação: informa sem alarme nem cobrança.
  aviso: { color: cores.plum },
  vazio: {
    gap: espaco.sm,
    padding: espaco.md,
    borderRadius: raio.cartao,
    backgroundColor: papeis.superficieSuave,
  },
});
