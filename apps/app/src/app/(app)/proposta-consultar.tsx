import { router } from 'expo-router';

import { ConteudoProposta } from '@/features/proposta/conteudo-proposta';
import { textos } from '@/textos';
import { Botao, Tela } from '@/ui/componentes';

// HU27: rever a proposta depois do primeiro uso, sem passar por ela de novo.
export default function PropostaConsultar() {
  return (
    <Tela fundo="papel">
      <ConteudoProposta />
      <Botao
        titulo={textos.proposta.voltar}
        variante="link"
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace('/conta');
        }}
      />
    </Tela>
  );
}
