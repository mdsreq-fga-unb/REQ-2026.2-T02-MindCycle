import type { Pin, TipoPin } from '@mindcycle/shared';

import type { RetornoPin } from './pin-comum';
import { PinNumerico } from './pin-numerico';
import { PinPetalas } from './pin-petalas';

/** A flor ou o teclado, conforme o tipo de PIN da conta. */
export function PinEntrada({
  tipo,
  aoCompletar,
  desabilitado,
  retorno,
  aoTerminarAcerto,
}: {
  tipo: TipoPin;
  aoCompletar: (pin: Pin) => void;
  desabilitado?: boolean;
  /** Resultado da conferência; a `chave` muda a cada tentativa. */
  retorno?: RetornoPin;
  /** Chamada ao fim da animação de acerto (na hora, com movimento reduzido). */
  aoTerminarAcerto?: () => void;
}) {
  const Componente = tipo === 'numerico' ? PinNumerico : PinPetalas;
  return (
    <Componente
      aoCompletar={aoCompletar}
      desabilitado={desabilitado}
      retorno={retorno}
      aoTerminarAcerto={aoTerminarAcerto}
    />
  );
}
