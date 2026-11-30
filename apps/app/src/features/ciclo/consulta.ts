import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/endpoints';

export const chaveCiclo = ['ciclo'];

export function useCiclo({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: chaveCiclo, queryFn: api.ciclo, enabled });
}
