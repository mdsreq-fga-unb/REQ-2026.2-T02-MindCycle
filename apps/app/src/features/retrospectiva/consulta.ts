import { useQueries, useQuery } from '@tanstack/react-query';
import { api } from '@/api/endpoints';

import type { MesAno } from './historico';

export const chaveRetrospectiva = ['retrospectiva'];

const consultaDoMes = ({ ano, mes }: MesAno) => ({
  queryKey: [...chaveRetrospectiva, ano, mes],
  queryFn: () => api.retrospectivaMensal(ano, mes),
});

/** HU23: o conteúdo mensal da usuária para o mês informado. */
export function useRetrospectivaMensal(ano: number, mes: number) {
  return useQuery(consultaDoMes({ ano, mes }));
}

/**
 * HU23 e HU31: o mesmo conteúdo mensal de vários meses, na ordem pedida. Cada mês
 * usa a chave da retrospectiva, então um mês já aberto vem do cache.
 */
export function useRetrospectivas(meses: MesAno[]) {
  return useQueries({ queries: meses.map(consultaDoMes) });
}
