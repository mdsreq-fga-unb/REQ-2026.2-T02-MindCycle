import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import type { PreferenciasNotificacao, PreferenciasNotificacaoDto } from '@mindcycle/shared';

import { api } from '@/api/endpoints';

import { agendadorDoAparelho } from './agendador';
import { criarControleNotificacoes } from './controle';

export const chavePreferenciasNotificacao = ['notificacoes', 'preferencias'] as const;

export const controleNotificacoes = criarControleNotificacoes(agendadorDoAparelho);

export function usePreferenciasNotificacao() {
  return useQuery({
    queryKey: chavePreferenciasNotificacao,
    queryFn: api.preferenciasNotificacao,
  });
}

/**
 * Sincronização (HU29): cada vez que as preferências chegam da API, ao abrir o
 * app ou ao voltar a ele, este aparelho as aplica. Desligadas em outro aparelho,
 * os agendamentos daqui caem neste momento.
 */
export function useSincronizarNotificacoes() {
  const { data } = usePreferenciasNotificacao();
  useEffect(() => {
    if (data) {
      controleNotificacoes.aplicar(data).catch(avisarEmDev);
    }
  }, [data]);
}

export function useAtualizarPreferenciasNotificacao() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: PreferenciasNotificacaoDto) =>
      api.atualizarPreferenciasNotificacao(dados),
    // Desligou: cancela já neste aparelho, sem esperar a resposta da API (decisão
    // da HU29). Se o PUT falhar, nada se perde: religar não restaura avisos antigos.
    onMutate: async (dados) => {
      if (!dados.ativas) {
        await controleNotificacoes.limpar().catch(avisarEmDev);
      }
    },
    onSuccess: (gravadas: PreferenciasNotificacao) => {
      queryClient.setQueryData(chavePreferenciasNotificacao, gravadas);
    },
  });
}

/** Falhas do módulo nativo não travam a tela, mas aparecem no desenvolvimento. */
export function avisarEmDev(erro: unknown) {
  if (__DEV__) {
    console.warn('[notificacoes]', erro);
  }
}
