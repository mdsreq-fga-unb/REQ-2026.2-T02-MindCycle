import { StyleSheet, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { dataLocal, formatarDataBr, type Tarefa } from '@mindcycle/shared';

import { textos } from '@/textos';
import { Botao, Confirmacao, Texto } from '@/ui/componentes';
import { duracoes, useMovimentoReduzido } from '@/ui/movimento';
import { Pressionavel } from '@/ui/pressionavel';
import { espaco, papeis, raio, sombra, tipos } from '@/ui/tema';
import { DatasDaTarefa } from './datas-da-tarefa';
import { FormularioAdiamento } from './formulario-adiamento';
import { MetadadosDaTarefa } from './metadados-da-tarefa';
import { ConcluirNoCartao } from './concluir-no-cartao';
import { FeedbackConclusao } from './feedback-conclusao';
import { AcaoNoCartao } from './acoes-no-cartao';
import { OndaEdicao, duracaoOndaEdicao, type OrigemOnda } from './onda-edicao';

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
  const reduzir = useMovimentoReduzido();
  const [adiando, setAdiando] = useState<string>();
  const [concluindo, setConcluindo] = useState<string>();
  const [excluindo, setExcluindo] = useState<string>();
  const [onda, setOnda] = useState<OrigemOnda & { id: string }>();
  const medidas = useRef(new Map<string, { largura: number; altura: number }>());
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(temporizador.current), []);
  function abrir(tarefa: Tarefa, ponto?: { locationX: number; locationY: number }) {
    const id = tarefa.id;
    if (temporizador.current !== undefined) return;
    const navegar = () =>
      router.push({
        pathname: '/tarefa',
        params: tarefa.concluidaEm ? { id, somenteLeitura: '1' } : { id },
      });
    const tamanho = medidas.current.get(id);
    if (reduzir || !tamanho || tamanho.largura <= 0 || tamanho.altura <= 0) {
      navegar();
      return;
    }
    setOnda({
      id,
      ...tamanho,
      x: Number.isFinite(ponto?.locationX)
        ? Math.max(0, Math.min(tamanho.largura, ponto!.locationX))
        : tamanho.largura / 2,
      y: Number.isFinite(ponto?.locationY)
        ? Math.max(0, Math.min(tamanho.altura, ponto!.locationY))
        : tamanho.altura / 2,
    });
    temporizador.current = setTimeout(() => {
      temporizador.current = undefined;
      setOnda(undefined);
      navegar();
    }, duracaoOndaEdicao + duracoes.toque);
  }
  const [ocupada, setOcupada] = useState<string>();
  const [retornoAcao, setRetornoAcao] = useState<string>();
  const [ultimaConcluida, setUltimaConcluida] = useState<string>();
  const retornoConclusao = ultimaConcluida ? (
    <View style={styles.lista}>
      <Texto style={styles.tituloTarefa}>{ultimaConcluida}</Texto>
      <FeedbackConclusao key={ultimaConcluida} />
    </View>
  ) : null;
  const [confirmacao, setConfirmacao] = useState<{
    id: string;
    texto: string;
  }>();
  if (tarefas.length === 0) {
    return (
      <>
        <Confirmacao>{retornoAcao}</Confirmacao>
        {retornoConclusao}
        <View style={styles.vazio}>
          <SymbolView
            name={{ ios: 'checklist', android: 'checklist', web: 'checklist' }}
            size={40}
            tintColor={papeis.acentoTexto}
            aria-hidden
          />
          {concluidas ? (
            <Texto suave>{textos.tarefas.concluidasVazias}</Texto>
          ) : (
            <>
              <Texto accessibilityRole="header" style={styles.destaque}>
                {textos.tarefas.vazio.titulo}
              </Texto>
              <Texto suave>{textos.tarefas.vazio.texto}</Texto>
            </>
          )}
        </View>
      </>
    );
  }
  return (
    <Animated.View style={styles.lista} layout={reduzir ? undefined : transicao}>
      <Confirmacao>{retornoAcao}</Confirmacao>
      {retornoConclusao}
      {tarefas.map((tarefa) => (
        <Animated.View
          key={tarefa.id}
          testID={`cartao-${tarefa.id}`}
          pointerEvents={onda?.id === tarefa.id ? 'none' : 'auto'}
          onLayout={({ nativeEvent: { layout } }) => {
            medidas.current.set(tarefa.id, {
              largura: layout.width,
              altura: layout.height,
            });
          }}
          style={[
            styles.cartao,
            (adiando === tarefa.id ||
              concluindo === tarefa.id ||
              excluindo === tarefa.id) &&
              styles.expandido,
          ]}
          entering={reduzir ? undefined : FadeIn.duration(duracoes.curta)}
          exiting={reduzir ? undefined : FadeOut.duration(duracoes.curta)}
          layout={reduzir ? undefined : transicao}
        >
          <>
            {onda?.id === tarefa.id && <OndaEdicao {...onda} />}
            {adiando !== tarefa.id &&
              concluindo !== tarefa.id &&
              excluindo !== tarefa.id && (
                <Pressionavel
                  accessibilityRole="button"
                  accessibilityLabel={
                    tarefa.concluidaEm
                      ? textos.tarefas.detalhe.rotuloAbrir(tarefa.titulo)
                      : `${textos.tarefas.detalhe.editar}: ${tarefa.titulo}`
                  }
                  disabled={ocupada === tarefa.id}
                  escalaPressionado={1}
                  style={StyleSheet.absoluteFill}
                  onPress={(evento) => {
                    setConfirmacao(undefined);
                    abrir(tarefa, evento?.nativeEvent);
                  }}
                />
              )}
            <View style={styles.cabecalhoCartao} pointerEvents="box-none">
              {!tarefa.concluidaEm &&
                adiando !== tarefa.id &&
                concluindo !== tarefa.id &&
                excluindo !== tarefa.id && (
                  <View
                    testID={`icone-editar-${tarefa.id}`}
                    style={styles.acaoIcone}
                    pointerEvents="none"
                    aria-hidden
                  >
                    <SymbolView
                      name={{
                        ios: 'square.and.pencil',
                        android: 'edit_square',
                        web: 'edit_square',
                      }}
                      size={22}
                      tintColor={papeis.acentoTexto}
                    />
                  </View>
                )}
              <View style={styles.tituloCartao} pointerEvents="none">
                <Texto style={styles.tituloTarefa}>{tarefa.titulo}</Texto>
              </View>
              {adiando !== tarefa.id &&
                concluindo !== tarefa.id &&
                excluindo !== tarefa.id && (
                  <View style={styles.acoes} pointerEvents="box-none">
                    <Pressionavel
                      accessibilityRole="button"
                      accessibilityLabel={`${textos.tarefas.detalhe.excluir}: ${tarefa.titulo}`}
                      accessibilityHint={textos.tarefas.detalhe.avisoExclusao}
                      disabled={ocupada === tarefa.id}
                      style={styles.acaoIcone}
                      onPress={() => {
                        setAdiando(undefined);
                        setConcluindo(undefined);
                        setConfirmacao(undefined);
                        setExcluindo(tarefa.id);
                      }}
                    >
                      <SymbolView
                        name={{ ios: 'xmark', android: 'close', web: 'close' }}
                        size={20}
                        tintColor={papeis.perigo}
                        aria-hidden
                      />
                    </Pressionavel>
                    {!tarefa.concluidaEm && (
                      <Pressionavel
                        accessibilityRole="button"
                        accessibilityLabel={`${textos.tarefas.detalhe.concluir}: ${tarefa.titulo}`}
                        accessibilityHint={textos.tarefas.detalhe.avisoConclusao}
                        style={styles.acaoIcone}
                        onPress={() => {
                          setAdiando(undefined);
                          setConfirmacao(undefined);
                          setConcluindo(tarefa.id);
                        }}
                      >
                        <SymbolView
                          name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                          size={20}
                          tintColor={papeis.acentoTexto}
                          aria-hidden
                        />
                      </Pressionavel>
                    )}
                  </View>
                )}
            </View>
            <View pointerEvents="none">
              {tarefa.concluidaEm ? (
                <Texto style={tipos.apoio}>
                  {textos.tarefas.concluidaEm(
                    formatarDataBr(dataLocal(new Date(tarefa.concluidaEm), fuso)),
                  )}
                </Texto>
              ) : (
                <DatasDaTarefa tarefa={tarefa} hoje={hoje} />
              )}
            </View>
            <View style={styles.rodape} pointerEvents="box-none">
              <View style={styles.metadados} pointerEvents="none">
                <MetadadosDaTarefa tarefa={tarefa} />
              </View>
              {tarefa.concluidaEm && excluindo !== tarefa.id && (
                <AcaoNoCartao
                  id={tarefa.id}
                  titulo={tarefa.titulo}
                  tipo="reabrir"
                  aoOcupar={(valor) => setOcupada(valor ? tarefa.id : undefined)}
                  aoConcluir={() =>
                    setRetornoAcao(`${tarefa.titulo}: ${textos.tarefas.detalhe.reaberta}`)
                  }
                />
              )}
              {!tarefa.concluidaEm &&
                adiando !== tarefa.id &&
                concluindo !== tarefa.id &&
                excluindo !== tarefa.id && (
                  <Botao
                    titulo={textos.tarefas.adiamento.abrir}
                    rotuloAcessivel={textos.tarefas.adiamento.rotuloAbrir(tarefa.titulo)}
                    variante="secundario"
                    onPress={() => {
                      setConfirmacao(undefined);
                      setConcluindo(undefined);
                      setAdiando(tarefa.id);
                    }}
                  />
                )}
            </View>
            {excluindo === tarefa.id && (
              <AcaoNoCartao
                key={`excluir-${tarefa.id}`}
                id={tarefa.id}
                titulo={tarefa.titulo}
                tipo="excluir"
                aoOcupar={(valor) => setOcupada(valor ? tarefa.id : undefined)}
                aoCancelar={() => setExcluindo(undefined)}
                aoConcluir={() => {
                  setExcluindo(undefined);
                  setRetornoAcao(`${tarefa.titulo}: ${textos.tarefas.detalhe.excluida}`);
                }}
              />
            )}
            {confirmacao?.id === tarefa.id && (
              <Confirmacao>{confirmacao.texto}</Confirmacao>
            )}
            {!tarefa.concluidaEm && concluindo === tarefa.id && (
              <ConcluirNoCartao
                id={tarefa.id}
                aoCancelar={() => setConcluindo(undefined)}
                aoConcluir={() => {
                  setConcluindo(undefined);
                  setUltimaConcluida(tarefa.titulo);
                }}
              />
            )}
            {!tarefa.concluidaEm && adiando === tarefa.id && (
              <FormularioAdiamento
                tarefa={tarefa}
                hoje={hoje}
                aoCancelar={() => setAdiando(undefined)}
                aoConcluir={() => {
                  setAdiando((atual) => (atual === tarefa.id ? undefined : atual));
                  setConfirmacao({
                    id: tarefa.id,
                    texto: textos.tarefas.adiamento.confirmado,
                  });
                }}
              />
            )}
          </>
        </Animated.View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  lista: { gap: espaco.md },
  cartao: {
    padding: espaco.md,
    gap: espaco.sm,
    borderRadius: raio.cartao,
    backgroundColor: papeis.superficie,
    borderWidth: 1,
    borderColor: papeis.superficie,
    ...sombra.cartao,
  },
  expandido: { borderColor: papeis.acentoTexto },
  tituloCartao: { flex: 1, minWidth: 0, paddingVertical: espaco.sm },
  cabecalhoCartao: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espaco.sm,
  },
  tituloTarefa: { ...tipos.cartao, fontWeight: '700', flexShrink: 1 },
  acoes: { flexDirection: 'row' },
  acaoIcone: {
    width: 44,
    height: 44,
    borderRadius: raio.campo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rodape: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: espaco.sm,
    borderTopWidth: 1,
    borderTopColor: papeis.superficieSuave,
    paddingTop: espaco.sm,
  },
  metadados: { flex: 1, flexBasis: 150 },
  destaque: tipos.cartao,
  vazio: {
    gap: espaco.sm,
    paddingVertical: espaco.xl,
    alignItems: 'center',
  },
});
