import { router } from 'expo-router';

import { GerenciarMedicacoes } from '@/features/medicacoes/gerenciar-medicacoes';
import { textos } from '@/textos';
import { Botao, Tela, Texto, Titulo } from '@/ui/componentes';

// HU30. Abre pela aba Conta, na seção "Sua saúde".
export default function Medicacoes() {
  return (
    <Tela noTopo>
      <Titulo>{textos.medicacoes.titulo}</Titulo>
      <Texto suave>{textos.medicacoes.intro}</Texto>
      <GerenciarMedicacoes />
      <Botao
        titulo={textos.medicacoes.voltar}
        variante="link"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/conta'))}
      />
    </Tela>
  );
}
