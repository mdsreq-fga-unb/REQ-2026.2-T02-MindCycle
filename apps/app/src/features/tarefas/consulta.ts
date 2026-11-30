import { useQuery } from '@tanstack/react-query';

import { api } from '@/api/endpoints';
import { chaveTarefa, chaveTarefas } from './cache';

export { chaveTarefa, chaveTarefas } from './cache';

export function useTarefas(
  concluidas = false,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: [...chaveTarefas, concluidas ? 'concluidas' : 'abertas'],
    queryFn: concluidas ? api.tarefasConcluidas : api.tarefas,
    enabled,
  });
}

export function useTarefa(id?: string) {
  return useQuery({
    queryKey: chaveTarefa(id ?? ''),
    queryFn: () => api.tarefa(id!),
    enabled: Boolean(id),
  });
}
