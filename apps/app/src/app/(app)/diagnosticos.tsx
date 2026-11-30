import { router } from 'expo-router';

import { GerenciarDiagnosticos } from '@/features/diagnosticos/gerenciar-diagnosticos';
import { textos } from '@/textos';
import { Botao, Tela, Texto, Titulo } from '@/ui/componentes';

// HU34. Abre pela aba Conta, na seção "Sua saúde".
export default function Diagnosticos() {
  return (
    <Tela noTopo>
      <Titulo>{textos.diagnosticos.titulo}</Titulo>
      <Texto suave>{textos.diagnosticos.intro}</Texto>
      <GerenciarDiagnosticos />
      <Botao
        titulo={textos.diagnosticos.voltar}
        variante="link"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/conta'))}
      />
    </Tela>
  );
}
