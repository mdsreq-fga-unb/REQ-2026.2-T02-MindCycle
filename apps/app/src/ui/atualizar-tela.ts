import { useQueryClient } from '@tanstack/react-query';

/**
 * O que o puxar para atualizar faz: refaz as consultas ativas, que são as da
 * aba aberta (as das outras abas só são refeitas quando a usuária chegar nelas).
 * Se a rede falhar, a promessa rejeita e quem chama só para de girar a lua.
 */
export function useAtualizarTela(): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.refetchQueries({ type: 'active' });
}
