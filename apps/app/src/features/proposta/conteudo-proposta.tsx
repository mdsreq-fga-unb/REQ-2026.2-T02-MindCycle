import { View } from 'react-native';

import { textos } from '@/textos';
import { Texto, Titulo } from '@/ui/componentes';
import { espaco } from '@/ui/tema';

const t = textos.proposta;

// HU27: o mesmo texto no primeiro uso e em Conta > Sobre o MindCycle.
export function ConteudoProposta() {
  return (
    <>
      <Titulo>{t.titulo}</Titulo>
      <Texto>{t.introducao}</Texto>
      {t.itens.map((item) => (
        <View key={item.titulo} style={{ gap: espaco.xs }}>
          <Texto accessibilityRole="header" style={{ fontWeight: '700' }}>
            {item.titulo}
          </Texto>
          <Texto suave>{item.texto}</Texto>
        </View>
      ))}
    </>
  );
}
