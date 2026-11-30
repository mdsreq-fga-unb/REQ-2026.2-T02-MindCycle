import { View } from 'react-native';

import { textos } from '@/textos';
import { Texto, Titulo } from '@/ui/componentes';
import { espaco } from '@/ui/tema';

import { PontoProposta } from './ponto-proposta';

const t = textos.proposta;

// HU27: o mesmo conteúdo no primeiro uso e em Conta > Sobre o MindCycle.
export function ConteudoProposta() {
  return (
    <>
      <Titulo>{t.titulo}</Titulo>
      <Texto>{t.introducao}</Texto>
      <Texto suave>{t.dica}</Texto>
      <View style={{ gap: espaco.md }}>
        {t.itens.map((item) => (
          <PontoProposta key={item.id} item={item} />
        ))}
      </View>
    </>
  );
}
