import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { PraticaAcolhimento, SugestaoAcolhimento } from '@mindcycle/shared';

import { textos } from '@/textos';
import { Texto } from '@/ui/componentes';
import { cores, espaco, raio } from '@/ui/tema';

const t = textos.acolhimento.sugestoes;
const tf = textos.acolhimento.favoritas;

/**
 * HU33: o que a lista precisa para cada cartão poder ser guardado como favorito.
 * Sem isso (as favoritas ainda carregando, por exemplo), o cartão não mostra a
 * opção, para nunca exibir como desmarcada uma prática que já é favorita.
 */
export interface ControleFavoritas {
  favoritas: ReadonlySet<PraticaAcolhimento>;
  aoAlternar: (pratica: PraticaAcolhimento, marcar: boolean) => void;
}

// Coração do Material Symbols ("favorite"), em caixa de 24.
const CORACAO =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';
const TAMANHO_CORACAO = 28;

/**
 * HU33: o coração que guarda a prática como favorita. Vazado quando não é,
 * cheio na cor de destaque quando é: o estado muda o desenho, não só a cor.
 * Sem texto na tela, o leitor de tela recebe o que o toque faz e o estado
 * "selecionado" (RNF10). As duas cores passam de 3:1 sobre branco (RNF11):
 * plum 5,42 e roseDeep 3,80.
 */
function BotaoFavorita({
  nome,
  favorita,
  onPress,
}: {
  nome: string;
  favorita: boolean;
  onPress: () => void;
}) {
  const cor = favorita ? cores.roseDeep : cores.plum;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={favorita ? tf.tirar(nome) : tf.guardar(nome)}
      accessibilityState={{ selected: favorita }}
      onPress={onPress}
      style={({ pressed }) => [styles.coracao, pressed && styles.pressionado]}>
      <Svg
        testID={favorita ? 'coracao-cheio' : 'coracao-vazado'}
        width={TAMANHO_CORACAO}
        height={TAMANHO_CORACAO}
        viewBox="0 0 24 24">
        <Path
          d={CORACAO}
          fill={favorita ? cor : 'none'}
          stroke={cor}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

/**
 * HU21: uma prática de acolhimento. O cartão mostra a prática e quanto tempo
 * ela leva — o "breve" do RF21 fica à vista, não só no contrato da API.
 */
export function CartaoPratica({
  pratica,
  controle,
}: {
  pratica: SugestaoAcolhimento;
  controle?: ControleFavoritas;
}) {
  const nome = t.nomes[pratica.id];
  const favorita = controle?.favoritas.has(pratica.id) ?? false;
  return (
    <View style={styles.cartao}>
      <View accessible accessibilityLabel={t.rotuloAcessivel(nome, pratica.duracaoMinutos)} style={styles.conteudo}>
        <View style={styles.cabecalho}>
          <Texto style={styles.nome}>{nome}</Texto>
          <Texto suave>{t.duracao(pratica.duracaoMinutos)}</Texto>
        </View>
        <Texto suave>{t.comoFazer[pratica.id]}</Texto>
      </View>
      {controle && (
        <BotaoFavorita
          nome={nome}
          favorita={favorita}
          onPress={() => controle.aoAlternar(pratica.id, !favorita)}
        />
      )}
    </View>
  );
}

/**
 * HU21: as práticas sugeridas para o dia. A sugestão é um convite, e aceitar ou
 * não é fora do app; o único toque possível é guardá-la como favorita (HU33).
 */
export function ListaSugestoes({
  sugestoes,
  controle,
}: {
  sugestoes: SugestaoAcolhimento[];
  controle?: ControleFavoritas;
}) {
  if (sugestoes.length === 0) {
    return <Texto suave>{t.vazio}</Texto>;
  }
  return (
    <View style={styles.lista}>
      {sugestoes.map((sugestao) => (
        <CartaoPratica key={sugestao.id} pratica={sugestao} controle={controle} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { gap: espaco.sm },
  // O coração fica no canto de cima, à direita do texto, que quebra linha ao
  // lado dele na fonte ampliada.
  cartao: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: espaco.md,
    gap: espaco.sm,
    borderRadius: raio.campo,
    backgroundColor: cores.white,
    borderWidth: 1,
    borderColor: cores.blush,
  },
  conteudo: { flex: 1, gap: espaco.xs },
  // A duração fica ao lado do nome, e desce para baixo dele na fonte ampliada.
  cabecalho: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: espaco.sm,
  },
  nome: { fontWeight: '700' },
  // 48 x 48 de área de toque; a margem negativa encosta o desenho no canto do
  // cartão sem aumentar o espaço interno dele.
  coracao: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -espaco.sm,
    marginRight: -espaco.sm,
    borderRadius: raio.botao,
  },
  pressionado: { opacity: 0.6 },
});
