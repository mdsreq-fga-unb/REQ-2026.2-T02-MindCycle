import type { SituacaoCiclo } from '@mindcycle/shared';

import { cores, coresFase } from '@/ui/tema';

import { useCiclo } from './consulta';

/** Cor da fase de hoje, ou rose quando a fase não foi estimada (ou não há ciclo). */
export function corDaFase(situacao: SituacaoCiclo | undefined): string {
  return situacao?.estimada ? coresFase[situacao.fase] : cores.rose;
}

/** Para o fundo Maré das abas. Reaproveita a consulta do ciclo, que já é compartilhada. */
export function useCorDaFaseHoje(): string {
  return corDaFase(useCiclo().data?.situacao);
}
