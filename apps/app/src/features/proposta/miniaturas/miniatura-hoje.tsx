import { StyleSheet, View } from 'react-native';

import { textos } from '@/textos';
import { Botao, Chip, SeletorNivel, Texto, Titulo } from '@/ui/componentes';
import { cores, espaco } from '@/ui/tema';

import { Cartao, Destaque, Moldura, type PropsMiniatura } from './moldura';

const nada = () => {};
const [primeira, segunda] = textos.proposta.exemplos.tarefas;

/** Aba Hoje: o registro de como ela está, as tarefas do dia e o aviso de sobrecarga. */
export function MiniaturaHoje({ largura, destacar }: PropsMiniatura) {
  const checkin = textos.checkin;
  return (
    <Moldura id="hoje" largura={largura}>
      <Titulo>{textos.hoje.titulo}</Titulo>
      <Destaque numero={1} visivel={destacar}>
        <Cartao>
          <Texto style={styles.negrito}>{checkin.titulo}</Texto>
          <SeletorNivel
            rotulo={checkin.disposicao.rotulo}
            rotulos={checkin.disposicao.niveis}
            valor={2}
            aoMudar={nada}
          />
          <View style={styles.linha}>
            <Chip
              rotulo={checkin.sintomas.nomes.cansaco}
              detalhe={checkin.sintomas.intensidades[1]}
              marcado
              onPress={nada}
            />
            <Chip rotulo={checkin.sintomas.nomes.colica} marcado={false} onPress={nada} />
          </View>
        </Cartao>
      </Destaque>
      <Destaque numero={2} visivel={destacar}>
        <Cartao>
          <Texto style={styles.negrito}>{textos.hoje.plano.titulo}</Texto>
          {[primeira, segunda].map((tarefa, i) => (
            <View key={tarefa.titulo} style={styles.tarefa}>
              <Texto style={styles.posicao}>{textos.hoje.plano.posicao(i + 1)}</Texto>
              <Texto>{tarefa.titulo}</Texto>
            </View>
          ))}
        </Cartao>
      </Destaque>
      <Destaque numero={3} visivel={destacar}>
        <Cartao>
          <Texto style={styles.negrito}>{textos.sobrecarga.titulo}</Texto>
          <Botao titulo={textos.sobrecarga.abrir} variante="link" onPress={nada} />
        </Cartao>
      </Destaque>
    </Moldura>
  );
}

const styles = StyleSheet.create({
  negrito: { fontWeight: '700' },
  linha: { flexDirection: 'row', gap: espaco.sm },
  tarefa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    paddingTop: espaco.sm,
    borderTopWidth: 1,
    borderTopColor: cores.blush,
  },
  posicao: { fontWeight: '700', color: cores.plum },
});
