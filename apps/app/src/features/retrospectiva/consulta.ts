import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/endpoints';

export const chaveRetrospectiva = ['retrospectiva'];

/** HU23: o conteúdo mensal da usuária para o mês informado. */
export function useRetrospectivaMensal(ano: number, mes: number) {
  return useQuery({
    queryKey: [...chaveRetrospectiva, ano, mes],
    queryFn: () => api.retrospectivaMensal(ano, mes),
  });
}
