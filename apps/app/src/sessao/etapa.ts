import type { Usuaria } from '@mindcycle/shared';

/** O grupo de telas que a usuária vê agora; o _layout raiz libera só ele. */
export type Etapa = 'entrada' | 'proposta' | 'termos' | 'pin' | 'app';

export function etapaDaSessao({
  autenticada,
  conta,
  travada,
}: {
  autenticada: boolean;
  conta?: Pick<Usuaria, 'propostaVista' | 'termosAceitos'>;
  travada: boolean;
}): Etapa {
  if (!autenticada) {
    return 'entrada';
  }
  // HU11: só há trava com os termos aceitos, então ela nunca esconde as etapas abaixo.
  if (travada) {
    return 'pin';
  }
  // HU27: a apresentação do sistema abre o primeiro uso, antes dos termos.
  if (!conta?.propostaVista) {
    return 'proposta';
  }
  // HU12, RNF02: nada é registrado antes do aceite dos termos.
  if (!conta.termosAceitos) {
    return 'termos';
  }
  return 'app';
}
