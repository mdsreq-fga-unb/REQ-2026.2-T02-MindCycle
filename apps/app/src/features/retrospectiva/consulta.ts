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

/** HU31: dois meses encerrados para comparação lado a lado. */
export function useComparacaoMensal(
  ano1: number,
  mes1: number,
  ano2: number,
  mes2: number,
) {
  const mesesIguais = ano1 === ano2 && mes1 === mes2;
  return useQuery({
    queryKey: [...chaveRetrospectiva, 'comparacao', ano1, mes1, ano2, mes2],
    queryFn: () => api.comparacaoMensal(ano1, mes1, ano2, mes2),
    enabled: !mesesIguais,
  });
}
