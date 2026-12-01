import { useEffect, useRef, useState, type ComponentRef, type PropsWithChildren, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  Keyframe,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Intensidade, Nivel } from '@mindcycle/shared';

import { FundoCeu } from './fundos/fundo-ceu';
import { FundoMare } from './fundos/fundo-mare';
import { FundoPapel } from './fundos/fundo-papel';
import { curvaSuave, duracoes, molaSuave, molaToque, useMovimentoReduzido } from './movimento';
import { Pressionavel } from './pressionavel';
import { entradaDeEstado, saidaDeEstado } from './transicoes';
import { PuxarParaAtualizar } from './puxar-para-atualizar';
import { cores, coresIntensidade, espaco, larguraMaxima, papeis, raio, tipos } from './tema';

// Numa aba, a barra de abas já ocupa a margem inferior do aparelho.
// noTopo: o conteúdo começa no alto e ocupa a altura toda, para um bloco poder
// ir ao rodapé (com um espaçador flex: 1); sem ele, o conteúdo fica centralizado.
// fundo: decoração atrás do conteúdo, sempre escondida do leitor de tela. "mare"
// (abas) é uma faixa de ondas fixa acima da barra, na cor `corDaFase`; "ceu"
// (entrada) é um cabeçalho que rola junto; "papel" (termos) preenche a tela.
export function Tela({
  children,
  naAba,
  noTopo,
  fundo,
  corDaFase = cores.rose,
  aoAtualizar,
}: PropsWithChildren<{
  naAba?: boolean;
  noTopo?: boolean;
  fundo?: 'mare' | 'ceu' | 'papel';
  corDaFase?: string;
  /** Liga o puxar para atualizar (a lua); refaz as consultas da tela. */
  aoAtualizar?: () => Promise<unknown>;
}>) {
  const miolo = (
    <View style={[styles.conteudo, noTopo && styles.conteudoNoTopo]}>
      {fundo === 'ceu' && <FundoCeu />}
      {children}
    </View>
  );
  // Nas abas o conteúdo começa sempre no alto: centralizado, o título mudava de
  // lugar entre abas com muito e pouco conteúdo.
  const estiloRolagem = [styles.rolagem, (noTopo || naAba) && styles.rolagemNoTopo];
  return (
    <SafeAreaView
      style={styles.tela}
      edges={naAba ? ['top', 'left', 'right'] : undefined}>
      {fundo === 'papel' && <FundoPapel />}
      {aoAtualizar ? (
        <PuxarParaAtualizar aoAtualizar={aoAtualizar} contentContainerStyle={estiloRolagem}>
          {miolo}
        </PuxarParaAtualizar>
      ) : (
        <ScrollView contentContainerStyle={estiloRolagem} keyboardShouldPersistTaps="handled">
          {miolo}
        </ScrollView>
      )}
      {fundo === 'mare' && <FundoMare cor={corDaFase} />}
    </SafeAreaView>
  );
}

export function Titulo({ style, ...rest }: TextProps) {
  return <Text accessibilityRole="header" style={[styles.titulo, style]} {...rest} />;
}

/** Título de uma seção dentro da tela, um degrau abaixo do `Titulo`. */
export function TituloSecao({ style, ...rest }: TextProps) {
  return <Text accessibilityRole="header" style={[styles.tituloSecao, style]} {...rest} />;
}

export function Texto({
  suave,
  style,
  ...rest
}: TextProps & { suave?: boolean }) {
  return <Text style={[styles.texto, suave && styles.textoSuave, style]} {...rest} />;
}

/**
 * Campo de texto com rótulo. `ajuda` fica embaixo dele (um requisito, uma dica);
 * `erro` troca a ajuda por uma mensagem colada no campo, com borda em `perigo`,
 * e o leitor de tela ouve o erro junto com o nome do campo.
 */
export function Campo({
  rotulo,
  ajuda,
  erro,
  ref,
  style,
  ...rest
}: TextInputProps & { rotulo: string; ajuda?: ReactNode; erro?: string; ref?: Ref<ComponentRef<typeof TextInput>> }) {
  return (
    <View style={styles.campo}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <TextInput
        ref={ref}
        accessibilityLabel={rotulo}
        accessibilityHint={erro}
        placeholderTextColor={cores.inkSoft}
        style={[styles.entrada, erro ? styles.entradaComErro : null, style]}
        {...rest}
      />
      {erro ? (
        <View style={styles.erroCampo}>
          <Text style={styles.erroIcone} aria-hidden>
            !
          </Text>
          <Text style={styles.erroTexto}>{erro}</Text>
        </View>
      ) : (
        ajuda
      )}
    </View>
  );
}

export function Botao({
  titulo,
  icone,
  onPress,
  carregando,
  desabilitado = false,
  variante = 'primario',
  rotuloAcessivel,
}: {
  titulo: string;
  icone?: ReactNode;
  onPress: () => void;
  carregando?: boolean;
  desabilitado?: boolean;
  /** destrutivo: link em `perigo`, só para a ação que apaga dados. */
  variante?: 'primario' | 'secundario' | 'link' | 'destrutivo';
  /** Quando só o título não diz a que o botão se refere, como "Remover" numa lista. */
  rotuloAcessivel?: string;
}) {
  const primario = variante === 'primario';
  const secundario = variante === 'secundario';
  return (
    <Pressionavel
      accessibilityRole="button"
      accessibilityLabel={rotuloAcessivel}
      accessibilityState={{ busy: carregando, disabled: carregando || desabilitado }}
      disabled={carregando || desabilitado}
      onPress={onPress}
      style={[
        primario ? styles.botao : secundario ? styles.botaoSecundario : styles.link,
        desabilitado && styles.desabilitado,
      ]}>
      {carregando ? (
        <ActivityIndicator color={cores.ink} />
      ) : (
        <View style={styles.conteudoBotao}>
          {icone && <View aria-hidden>{icone}</View>}
          <Text
            style={
              primario || secundario
                ? styles.botaoTexto
                : variante === 'destrutivo'
                  ? styles.destrutivoTexto
                  : styles.linkTexto
            }>
            {titulo}
          </Text>
        </View>
      )}
    </Pressionavel>
  );
}

export function Interruptor({
  rotulo,
  valor,
  aoMudar,
  desabilitado = false,
}: {
  rotulo: string;
  valor: boolean;
  aoMudar: (valor: boolean) => void;
  desabilitado?: boolean;
}) {
  return (
    <View style={styles.interruptor}>
      <Text style={[styles.texto, styles.interruptorRotulo]}>{rotulo}</Text>
      <Switch
        accessibilityLabel={rotulo}
        value={valor}
        onValueChange={aoMudar}
        disabled={desabilitado}
        trackColor={{ false: cores.inkSoft, true: cores.roseDeep }}
        thumbColor={cores.white}
      />
    </View>
  );
}

/**
 * Número que se ajusta com "−" e "+", como os dias do ciclo. Pode começar sem
 * valor: o primeiro toque, em qualquer botão, põe o `inicial`, e só então o
 * número passa a valer. Para o leitor de tela, "−" e "+" são botões comuns e o
 * valor novo é anunciado a cada toque.
 */
export function Contador({
  rotulo,
  valor,
  inicial,
  minimo,
  maximo,
  aoMudar,
  formatar,
  textoVazio,
  rotuloDiminuir,
  rotuloAumentar,
}: {
  rotulo: string;
  /** Null enquanto a usuária não escolheu. */
  valor: number | null;
  /** O que o primeiro toque põe, quando ainda não há valor. */
  inicial: number;
  minimo: number;
  maximo: number;
  aoMudar: (valor: number) => void;
  /** Como o valor aparece e é lido, como "28 dias". */
  formatar: (valor: number) => string;
  textoVazio: string;
  rotuloDiminuir: string;
  rotuloAumentar: string;
}) {
  const reduzido = useMovimentoReduzido();
  // Sentido do último toque: "+" sobe o número novo por baixo, "−" por cima.
  const [sentido, setSentido] = useState<1 | -1 | 0>(0);
  // A altura da janela do odômetro vem do texto medido, para a fonte ampliada caber.
  const [altura, setAltura] = useState(0);
  const mudar = (passo: number) => {
    setSentido(passo > 0 ? 1 : -1);
    aoMudar(valor === null ? inicial : Math.min(maximo, Math.max(minimo, valor + passo)));
  };
  const texto = valor === null ? textoVazio : formatar(valor);
  const estiloValor = [styles.contadorValor, valor === null && styles.contadorVazio];
  const animar = !reduzido && sentido !== 0 && altura > 0;
  return (
    <View style={styles.campo}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <View style={styles.contador}>
        <PassoContador
          simbolo="−"
          rotulo={rotuloDiminuir}
          desativado={valor !== null && valor <= minimo}
          onPress={() => mudar(-1)}
        />
        <View style={styles.contadorJanela}>
          {/* O texto de verdade: define o tamanho da janela e o que o leitor de tela anuncia. */}
          <Text
            accessibilityLiveRegion="polite"
            onLayout={(e) => setAltura(e.nativeEvent.layout.height)}
            style={[estiloValor, styles.contadorMedida]}>
            {texto}
          </Text>
          {/* A cópia que se move, só para os olhos. */}
          <View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={StyleSheet.absoluteFill}>
            <Animated.Text
              key={texto}
              entering={animar ? odometroEntrada(sentido, altura) : undefined}
              exiting={animar ? odometroSaida(sentido, altura) : undefined}
              style={[estiloValor, styles.contadorCopia]}>
              {texto}
            </Animated.Text>
          </View>
        </View>
        <PassoContador
          simbolo="+"
          rotulo={rotuloAumentar}
          desativado={valor !== null && valor >= maximo}
          onPress={() => mudar(1)}
        />
      </View>
    </View>
  );
}

function odometroEntrada(sentido: 1 | -1 | 0, altura: number) {
  return new Keyframe({
    0: { opacity: 0, transform: [{ translateY: sentido * altura }] },
    100: { opacity: 1, transform: [{ translateY: 0 }], easing: curvaSuave },
  }).duration(duracoes.odometro);
}

function odometroSaida(sentido: 1 | -1 | 0, altura: number) {
  return new Keyframe({
    0: { opacity: 1, transform: [{ translateY: 0 }] },
    100: { opacity: 0, transform: [{ translateY: -sentido * altura }], easing: curvaSuave },
  }).duration(duracoes.odometro);
}

function PassoContador({
  simbolo,
  rotulo,
  desativado,
  onPress,
}: {
  simbolo: string;
  rotulo: string;
  desativado: boolean;
  onPress: () => void;
}) {
  return (
    <Pressionavel
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: desativado }}
      disabled={desativado}
      onPress={onPress}
      hitSlop={espaco.xs}
      style={[styles.passo, desativado && styles.passoDesativado]}>
      <Text style={styles.passoSimbolo}>{simbolo}</Text>
    </Pressionavel>
  );
}

/** Confirmação de uma ação que deu certo: em plum, sem alarde, e lida pelo leitor de tela. */
export function Confirmacao({ children }: PropsWithChildren) {
  const reduzido = useMovimentoReduzido();
  if (!children) {
    return null;
  }
  return (
    <Animated.Text
      accessibilityLiveRegion="polite"
      entering={entradaDeEstado(reduzido)}
      exiting={saidaDeEstado}
      style={styles.confirmacao}>
      {children}
    </Animated.Text>
  );
}

/** Escolha entre os três níveis (1 baixa, 2 média, 3 alta); a usuária toca em um. */
export function SeletorNivel({
  rotulo,
  rotulos,
  valor,
  aoMudar,
  desabilitado = false,
  colorirNiveis = false,
}: {
  rotulo: string;
  rotulos: Record<Nivel, string>;
  valor?: Nivel;
  aoMudar: (valor: Nivel) => void;
  desabilitado?: boolean;
  colorirNiveis?: boolean;
}) {
  const reduzido = useMovimentoReduzido();
  // Posição e largura de cada opção, medidas no layout; o indicador desliza até a marcada.
  const [medidas, setMedidas] = useState<Partial<Record<Nivel, { x: number; largura: number; altura: number }>>>({});
  const medida = valor === undefined ? undefined : medidas[valor];
  const paletaSelecionada = colorirNiveis && valor !== undefined ? coresIntensidade[valor] : undefined;
  const x = useSharedValue(0);
  const largura = useSharedValue(0);
  const altura = useSharedValue(0);
  const visivel = useSharedValue(0);
  const posicionado = useRef(false);

  useEffect(() => {
    if (!medida) {
      visivel.value = 0;
      posicionado.current = false;
      return;
    }
    visivel.value = 1;
    largura.value = medida.largura;
    altura.value = medida.altura;
    if (reduzido || !posicionado.current) {
      // A primeira marcação aparece no lugar, sem deslizar desde o canto.
      x.value = medida.x;
    } else {
      x.value = withSpring(medida.x, molaSuave);
    }
    posicionado.current = true;
  }, [medida, reduzido, x, largura, altura, visivel]);

  const estiloIndicador = useAnimatedStyle(() => ({
    opacity: visivel.value,
    width: largura.value,
    height: altura.value,
    transform: [{ translateX: x.value }],
  }));

  return (
    <View style={styles.campo}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={rotulo} style={styles.opcoes}>
        <Animated.View
          testID="indicador-nivel"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[
            styles.indicador,
            paletaSelecionada && { backgroundColor: paletaSelecionada.fundo },
            estiloIndicador,
          ]}
        />
        {([1, 2, 3] as const).map((nivel) => {
          const marcado = valor === nivel;
          // Enquanto o indicador não foi medido, a opção marcada se pinta sozinha.
          const sobreIndicador = marcado && medidas[nivel] !== undefined;
          const paleta = marcado && colorirNiveis ? coresIntensidade[nivel] : undefined;
          return (
            <Pressionavel
              key={nivel}
              accessibilityRole="radio"
              accessibilityLabel={rotulos[nivel]}
              accessibilityState={{ checked: marcado, disabled: desabilitado }}
              disabled={desabilitado}
              onPress={() => aoMudar(nivel)}
              onLayout={(e) => {
                const { x: ox, width, height } = e.nativeEvent.layout;
                setMedidas((atual) => {
                  const antes = atual[nivel];
                  return antes && antes.x === ox && antes.largura === width && antes.altura === height
                    ? atual
                    : { ...atual, [nivel]: { x: ox, largura: width, altura: height } };
                });
              }}
              style={[
                styles.opcao,
                marcado && (sobreIndicador ? styles.opcaoSobreIndicador : styles.opcaoMarcada),
                paleta && !sobreIndicador && { backgroundColor: paleta.fundo },
                desabilitado && styles.desabilitado,
              ]}>
              <Text
                style={[
                  styles.opcaoTexto,
                  marcado && styles.opcaoTextoMarcado,
                  paleta && { color: paleta.texto },
                ]}>
                {rotulos[nivel]}
              </Text>
            </Pressionavel>
          );
        })}
      </View>
    </View>
  );
}

/** Escolha de uma entre poucas opções com nome, como o uso de uma medicação (HU30). */
export function SeletorOpcao<T extends string>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
  desabilitado = false,
}: {
  rotulo: string;
  opcoes: readonly { valor: T; rotulo: string }[];
  valor?: T;
  aoMudar: (valor: T) => void;
  desabilitado?: boolean;
}) {
  return (
    <View style={styles.campo}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={rotulo} style={styles.opcoes}>
        {opcoes.map((opcao) => {
          const marcado = valor === opcao.valor;
          return (
            <Pressionavel
              key={opcao.valor}
              accessibilityRole="radio"
              accessibilityLabel={opcao.rotulo}
              accessibilityState={{ checked: marcado, disabled: desabilitado }}
              disabled={desabilitado}
              onPress={() => aoMudar(opcao.valor)}
              style={[
                styles.opcao,
                marcado && styles.opcaoMarcada,
                desabilitado && styles.desabilitado,
              ]}>
              <Text style={[styles.opcaoTexto, marcado && styles.opcaoTextoMarcado]}>
                {opcao.rotulo}
              </Text>
            </Pressionavel>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Opção que se marca e desmarca, como um sintoma. O estado marcado aparece na
 * borda e no `detalhe` (texto), nunca só na cor.
 */
export function Chip({
  rotulo,
  detalhe,
  marcado,
  onPress,
  rotuloAcessivel,
  dica,
  intensidade,
}: {
  rotulo: string;
  /** Texto sob o rótulo quando marcado, como a intensidade do sintoma. */
  detalhe?: string;
  marcado: boolean;
  onPress: () => void;
  /** O que o leitor de tela lê, quando difere de "rótulo" + estado. */
  rotuloAcessivel?: string;
  dica?: string;
  intensidade?: Intensidade;
}) {
  const paleta = marcado && intensidade ? coresIntensidade[intensidade] : undefined;
  const reduzido = useMovimentoReduzido();
  const pop = useSharedValue(1);
  const estiloPop = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const jaMarcado = useRef(marcado);

  // Ao virar marcado, um pop de escala até 1.08; desmarcar não anima.
  useEffect(() => {
    if (marcado && !jaMarcado.current && !reduzido) {
      pop.set(withSequence(
        withTiming(1.08, { duration: duracoes.toque }),
        withSpring(1, molaToque),
      ));
    }
    jaMarcado.current = marcado;
  }, [marcado, reduzido, pop]);

  return (
    <Animated.View style={estiloPop}>
      <Pressionavel
        accessibilityRole="checkbox"
        accessibilityLabel={rotuloAcessivel ?? rotulo}
        accessibilityHint={dica}
        accessibilityState={{ checked: marcado }}
        onPress={onPress}
        style={[styles.chip, marcado && styles.opcaoMarcada, paleta && { backgroundColor: paleta.fundo }]}>
        <Text style={[styles.opcaoTexto, marcado && styles.opcaoTextoMarcado, paleta && { color: paleta.texto }]}>
          {rotulo}
        </Text>
        {marcado && detalhe ? (
          <Animated.Text
            entering={reduzido ? undefined : FadeIn.duration(duracoes.curta)}
            exiting={reduzido ? undefined : FadeOut.duration(duracoes.curta)}
            style={[styles.chipDetalhe, paleta && { color: paleta.texto }]}>
            {detalhe}
          </Animated.Text>
        ) : null}
      </Pressionavel>
    </Animated.View>
  );
}

/** Mensagem de erro: borda na cor da marca e texto em ink, sem vermelho de alarme. */
export function Aviso({ children }: PropsWithChildren) {
  const reduzido = useMovimentoReduzido();
  if (!children) {
    return null;
  }
  return (
    <Animated.View
      accessibilityRole="alert"
      entering={entradaDeEstado(reduzido)}
      exiting={saidaDeEstado}
      style={styles.aviso}>
      <Text style={styles.texto}>{children}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.ground },
  rolagem: { flexGrow: 1, justifyContent: 'center', padding: espaco.lg },
  rolagemNoTopo: { justifyContent: 'flex-start' },
  conteudoNoTopo: { flexGrow: 1 },
  conteudo: {
    width: '100%',
    maxWidth: larguraMaxima,
    alignSelf: 'center',
    gap: espaco.md,
  },
  titulo: tipos.titulo,
  tituloSecao: tipos.secao,
  texto: { fontSize: 16, lineHeight: 24, color: cores.ink },
  textoSuave: { color: cores.inkSoft },
  campo: { gap: espaco.xs },
  rotulo: { fontSize: 14, fontWeight: '600', color: cores.ink },
  entrada: {
    minHeight: 48,
    paddingHorizontal: espaco.md,
    borderRadius: raio.campo,
    borderWidth: 1,
    borderColor: cores.inkSoft,
    backgroundColor: cores.white,
    fontSize: 16,
    color: cores.ink,
  },
  entradaComErro: { borderWidth: 2, borderColor: papeis.perigo, backgroundColor: '#FFF7F9' },
  erroCampo: { flexDirection: 'row', gap: espaco.sm, alignItems: 'flex-start' },
  erroIcone: {
    width: 20,
    height: 20,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: papeis.perigo,
    color: cores.white,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  erroTexto: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '600', color: papeis.perigo },
  botao: {
    minHeight: 48,
    paddingHorizontal: espaco.lg,
    borderRadius: raio.botao,
    backgroundColor: cores.rose,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conteudoBotao: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espaco.sm },
  botaoTexto: { fontSize: 16, fontWeight: '700', color: cores.ink, flexShrink: 1 },
  // Ação de apoio: contorno em plum sobre branco, para não competir com a principal.
  botaoSecundario: {
    minHeight: 48,
    paddingHorizontal: espaco.lg,
    borderRadius: raio.botao,
    borderWidth: 1.5,
    borderColor: cores.plum,
    backgroundColor: cores.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  linkTexto: { fontSize: 16, fontWeight: '600', color: cores.plum },
  destrutivoTexto: { fontSize: 16, fontWeight: '600', color: papeis.perigo },
  interruptor: { flexDirection: 'row', alignItems: 'center', gap: espaco.md },
  interruptorRotulo: { flex: 1 },
  confirmacao: { fontSize: 16, lineHeight: 24, fontWeight: '600', color: cores.plum },
  contador: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
    paddingHorizontal: espaco.sm,
    borderRadius: raio.campo,
    borderWidth: 1,
    borderColor: cores.inkSoft,
    backgroundColor: cores.white,
  },
  contadorValor: { fontSize: 20, fontWeight: '700', color: cores.ink },
  contadorJanela: { overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  contadorMedida: { opacity: 0 },
  contadorCopia: { textAlign: 'center', textAlignVertical: 'center', flex: 1 },
  contadorVazio: { fontSize: 16, fontWeight: '600', color: cores.inkSoft },
  passo: {
    width: 48,
    height: 48,
    borderRadius: raio.botao,
    backgroundColor: cores.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // No limite o botão some pela metade, e o leitor de tela anuncia "desativado".
  passoDesativado: { opacity: 0.4 },
  passoSimbolo: { fontSize: 24, lineHeight: 28, fontWeight: '700', color: cores.ink },
  opcoes: { flexDirection: 'row', gap: espaco.sm },
  opcao: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: espaco.sm,
    borderRadius: raio.campo,
    borderWidth: 1,
    borderColor: cores.inkSoft,
    backgroundColor: cores.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // A seleção não depende só da cor: a borda engrossa e o texto fica em negrito.
  opcaoMarcada: { borderWidth: 3, borderColor: cores.plum, backgroundColor: cores.rose },
  // Com o indicador deslizante atrás, a opção marcada fica transparente.
  opcaoSobreIndicador: { borderColor: 'transparent', backgroundColor: 'transparent' },
  indicador: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderRadius: raio.campo,
    borderWidth: 3,
    borderColor: cores.plum,
    backgroundColor: cores.rose,
  },
  opcaoTexto: { fontSize: 16, color: cores.ink },
  opcaoTextoMarcado: { fontWeight: '700' },
  chip: {
    minHeight: 48,
    paddingHorizontal: espaco.md,
    paddingVertical: espaco.sm,
    borderRadius: raio.campo,
    borderWidth: 1,
    borderColor: cores.inkSoft,
    backgroundColor: cores.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipDetalhe: { fontSize: 14, fontWeight: '700', color: cores.ink },
  desabilitado: { opacity: 0.55 },
  aviso: {
    padding: espaco.md,
    borderRadius: raio.campo,
    borderLeftWidth: 4,
    borderLeftColor: cores.roseDeep,
    backgroundColor: cores.blush,
  },
});
