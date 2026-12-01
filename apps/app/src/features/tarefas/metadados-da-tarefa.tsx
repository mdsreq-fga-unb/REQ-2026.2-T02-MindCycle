import type { Tarefa } from '@mindcycle/shared';
import { StyleSheet, View } from 'react-native';

import { textos } from '@/textos';
import { Texto } from '@/ui/componentes';
import { espaco, tipos } from '@/ui/tema';

export function MetadadosDaTarefa({ tarefa }: { tarefa: Tarefa }) {
  return (
    <View style={styles.metadados}>
      <Texto style={tipos.legenda}>
        {textos.tarefas.item.prioridade(textos.tarefas.niveis[tarefa.prioridade])}
      </Texto>
      <Texto style={tipos.legenda}>
        {textos.tarefas.item.energia(textos.tarefas.niveis[tarefa.energia])}
      </Texto>
      {tarefa.duracaoMinutos !== null && (
        <Texto style={tipos.legenda}>
          {textos.tarefas.item.duracao(tarefa.duracaoMinutos)}
        </Texto>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  metadados: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: espaco.sm },
});
