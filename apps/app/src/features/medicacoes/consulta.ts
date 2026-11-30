import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/endpoints';

export const chaveMedicacoes = ['medicacoes'] as const;

export function useMedicacoes() {
  return useQuery({ queryKey: chaveMedicacoes, queryFn: api.medicacoes });
}
