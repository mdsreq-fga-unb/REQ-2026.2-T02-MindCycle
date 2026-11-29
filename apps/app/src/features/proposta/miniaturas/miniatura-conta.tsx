import { View } from 'react-native';

import { textos } from '@/textos';
import { Botao, Texto, Titulo } from '@/ui/componentes';
import { espaco } from '@/ui/tema';

import { Destaque, Moldura, type PropsMiniatura } from './moldura';

const nada = () => {};

/** Conta: o PIN, os termos de uso e a exclusão da conta. */
export function MiniaturaConta({ largura, destacar }: PropsMiniatura) {
  return (
    <Moldura id="conta" largura={largura}>
      <Titulo>{textos.conta.titulo}</Titulo>
      <Texto>{textos.conta.email(textos.proposta.exemplos.email)}</Texto>
      <Destaque numero={1} visivel={destacar}>
        <View style={{ gap: espaco.sm }}>
          <Texto suave>{textos.pin.conta.semPin}</Texto>
          <Botao titulo={textos.pin.conta.proteger} onPress={nada} />
        </View>
      </Destaque>
      <Botao titulo={textos.proposta.consultar} variante="link" onPress={nada} />
      <Destaque numero={2} visivel={destacar}>
        <Botao titulo={textos.termos.consultar} variante="link" onPress={nada} />
      </Destaque>
      <Botao titulo={textos.conta.sair} variante="link" onPress={nada} />
      <Destaque numero={3} visivel={destacar}>
        <Botao titulo={textos.conta.excluir} variante="link" onPress={nada} />
      </Destaque>
    </Moldura>
  );
}
