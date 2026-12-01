import { formatarDataBr, type Tarefa } from '@mindcycle/shared';
import { StyleSheet, View } from 'react-native';

import { textos } from '@/textos';
import { Texto } from '@/ui/componentes';
import { espaco, papeis, tipos } from '@/ui/tema';
import { dataRelativa } from './data-relativa';

/** Mesmos nomes no cartão e no detalhe: execução e limite não são intercambiáveis. */
export function DatasDaTarefa({ tarefa, hoje }: { tarefa: Tarefa; hoje: string }) {
  function exibir(data: string) {
    const relativa = dataRelativa(data, hoje);
    const absoluta = formatarDataBr(data);
    return relativa === absoluta ? absoluta : `${relativa} · ${absoluta}`;
  }

  return (
    <View style={styles.bloco}>
      <View style={styles.datas}>
        <View style={styles.data}>
          <Texto style={tipos.legenda}>{textos.tarefas.item.rotuloPlanejamento}</Texto>
          <Texto style={styles.planejada}>{exibir(tarefa.dataPlanejada)}</Texto>
        </View>
        <View style={styles.data}>
          <Texto style={tipos.legenda}>{textos.tarefas.item.rotuloLimite}</Texto>
          <Texto style={tipos.apoio}>{exibir(tarefa.prazo)}</Texto>
        </View>
      </View>
      {!tarefa.concluidaEm && tarefa.dataPlanejada > tarefa.prazo && (
        <Texto style={tipos.legenda}>{textos.tarefas.item.depoisDoLimite}</Texto>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bloco: { gap: espaco.sm, paddingVertical: espaco.sm },
  datas: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.md },
  data: { flexGrow: 1, flexBasis: 140, minWidth: 0, gap: espaco.xs },
  planejada: { ...tipos.corpo, fontWeight: '600', color: papeis.acentoTexto },
});
