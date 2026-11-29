import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import type { PraticaAcolhimento } from '@mindcycle/shared';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { textos } from '@/textos';
import { Aviso, Botao, Texto } from '@/ui/componentes';
import { espaco } from '@/ui/tema';

import { useAlternarFavorita, useFavoritasAcolhimento } from './consulta';
import { CartaoPratica, type ControleFavoritas } from './lista-sugestoes';

const t = textos.acolhimento.favoritas;

/**
 * HU33: as favoritas da usuária e o controle para marcar e desmarcar, que a aba
 * passa também para os cartões das sugestões do dia. `controle` fica indefinido
 * até as favoritas chegarem da API.
 */
export function useFavoritas() {
  const consulta = useFavoritasAcolhimento();
  const alternar = useAlternarFavorita();
  const lista = consulta.data?.favoritas;

  const controle: ControleFavoritas | undefined = lista && {
    favoritas: new Set(lista.map((favorita) => favorita.id)),
    aoAlternar: (pratica: PraticaAcolhimento, marcar: boolean) => {
      alternar.mutate(
        { pratica, marcar },
        {
          // O leitor de tela não vê o aviso que aparece mais abaixo na aba.
          onError: (erro) =>
            AccessibilityInfo.announceForAccessibility(mensagemDeErro(erro)),
        },
      );
    },
  };

  return { consulta, alternar, controle };
}

/** HU33: a seção "Suas favoritas" da aba Acolhimento. */
export function SecaoFavoritas({ favoritas }: { favoritas: ReturnType<typeof useFavoritas> }) {
  const { consulta, alternar, controle } = favoritas;
  return (
    <View testID="secao-favoritas" style={styles.secao}>
      <Texto accessibilityRole="header" style={styles.titulo}>
        {t.titulo}
      </Texto>
      {alternar.isError && <Aviso>{mensagemDeErro(alternar.error)}</Aviso>}
      {consulta.isPending && <Texto suave>{t.carregando}</Texto>}
      {consulta.isError && (
        <View style={styles.secao}>
          <Aviso>{mensagemDeErro(consulta.error)}</Aviso>
          <Botao
            titulo={textos.conexao.tentarDeNovo}
            variante="link"
            onPress={() => void consulta.refetch()}
          />
        </View>
      )}
      {consulta.data &&
        (consulta.data.favoritas.length === 0 ? (
          <Texto suave>{t.vazio}</Texto>
        ) : (
          consulta.data.favoritas.map((favorita) => (
            <CartaoPratica key={favorita.id} pratica={favorita} controle={controle} />
          ))
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  secao: { gap: espaco.sm },
  titulo: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
});
