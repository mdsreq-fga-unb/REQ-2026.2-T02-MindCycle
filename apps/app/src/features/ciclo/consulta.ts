import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/endpoints';

export const chaveCiclo = ['ciclo'];

export function useCiclo({
  enabled = true,
  staleTime = 0,
}: { enabled?: boolean; staleTime?: number } = {}) {
  return useQuery({ queryKey: chaveCiclo, queryFn: api.ciclo, enabled, staleTime });
}
