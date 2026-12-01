import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { CodigoErro, type Pin } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { ErroApi } from '@/api/cliente';
import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Aviso, Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import type { RetornoPin } from '@/ui/pin-comum';
import { PinEntrada } from '@/ui/pin-entrada';

// HU11, RNF09: a trava da sessão. A conferência é no servidor, que conta os
// erros e bloqueia depois do limite.
export default function TravaPin() {
  const { conta, destravar, sair } = useSessao();
  const tipo = conta?.tipoPin ?? 'petalas';
  const queryClient = useQueryClient();
  const [retorno, setRetorno] = useState<RetornoPin>();
  const verificacao = useMutation({
    mutationFn: (pin: Pin) => api.verificarPin(pin),
    // A trava só some depois da animação de acerto (PinEntrada chama destravar).
    onSuccess: () => setRetorno({ tipo: 'acerto', chave: Date.now() }),
    onError: (e) => {
      setRetorno({ tipo: 'erro', chave: Date.now() });
      // O PIN foi removido em outro aparelho: a conta atualizada já não trava.
      if (e instanceof ErroApi && e.codigo === CodigoErro.PinNaoDefinido) {
        void queryClient.invalidateQueries({ queryKey: ['conta'] });
      }
    },
  });

  return (
    <Tela fundo="ceu">
      <Titulo>{textos.pin.trava.titulo}</Titulo>
      <Texto suave>{textos.pin.trava.subtitulo[tipo]}</Texto>
      <PinEntrada
        tipo={tipo}
        aoCompletar={(pin) => verificacao.mutate(pin)}
        desabilitado={verificacao.isPending || verificacao.isSuccess}
        retorno={retorno}
        aoTerminarAcerto={destravar}
      />
      <Aviso>{verificacao.isError && mensagemDeErro(verificacao.error)}</Aviso>
      <Texto suave>{textos.pin.trava.esqueciDica}</Texto>
      <Botao titulo={textos.pin.trava.esqueci} variante="link" onPress={sair} />
    </Tela>
  );
}
