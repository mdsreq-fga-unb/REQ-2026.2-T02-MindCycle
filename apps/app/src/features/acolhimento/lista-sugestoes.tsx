import { StyleSheet, View } from 'react-native';
import type { PraticaAcolhimento, SugestaoAcolhimento } from '@mindcycle/shared';

import { textos } from '@/textos';
import { Chip, Texto } from '@/ui/componentes';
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
        <View style={styles.opcao}>
          {/* O estado marcado aparece no texto da opção, não só na borda. */}
          <Chip
            rotulo={favorita ? tf.guardada : tf.guardar}
            rotuloAcessivel={tf.rotuloAcessivel(nome)}
            marcado={favorita}
            onPress={() => controle.aoAlternar(pratica.id, !favorita)}
          />
        </View>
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
  cartao: {
    padding: espaco.md,
    gap: espaco.sm,
    borderRadius: raio.campo,
    backgroundColor: cores.white,
    borderWidth: 1,
    borderColor: cores.blush,
  },
  conteudo: { gap: espaco.xs },
  // A duração fica ao lado do nome, e desce para baixo dele na fonte ampliada.
  cabecalho: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: espaco.sm,
  },
  nome: { fontWeight: '700' },
  opcao: { flexDirection: 'row' },
});
