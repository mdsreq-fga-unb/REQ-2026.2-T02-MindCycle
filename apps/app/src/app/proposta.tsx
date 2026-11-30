import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Usuaria } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { ConteudoProposta } from '@/features/proposta/conteudo-proposta';
import { textos } from '@/textos';
import { Aviso, Botao, Tela } from '@/ui/componentes';

// HU27: a apresentação abre o primeiro uso da conta, antes dos termos (HU12).
export default function Proposta() {
  const queryClient = useQueryClient();
  const vista = useMutation({
    mutationFn: api.marcarPropostaVista,
    // Com propostaVista na conta, a navegação segue para os termos.
    onSuccess: () =>
      queryClient.setQueryData<Usuaria>(['conta'], (conta) =>
        conta ? { ...conta, propostaVista: true } : conta,
      ),
  });

  return (
    <Tela fundo="papel">
      <ConteudoProposta />
      <Aviso>{vista.isError && mensagemDeErro(vista.error)}</Aviso>
      <Botao
        titulo={textos.proposta.comecar}
        carregando={vista.isPending}
        onPress={() => vista.mutate()}
      />
    </Tela>
  );
}
