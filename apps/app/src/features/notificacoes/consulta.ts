import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import type { PreferenciasNotificacao, PreferenciasNotificacaoDto } from '@mindcycle/shared';

import { api } from '@/api/endpoints';

import { agendadorDoAparelho } from './agendador';
import { criarControleNotificacoes } from './controle';
import { registroDoAparelho } from './registro';

export const chavePreferenciasNotificacao = ['notificacoes', 'preferencias'] as const;

export const controleNotificacoes = criarControleNotificacoes(agendadorDoAparelho, registroDoAparelho);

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
    // Mudança que protege mais (desligar as notificações ou as informações do
    // ciclo) vale já neste aparelho, sem esperar a API (RNF01): se o PUT falhar,
    // os avisos ficam mais discretos que a tela, nunca menos. Ligar os detalhes
    // só reescreve os avisos depois de gravado, pela sincronização.
    onMutate: async (dados) => {
      if (!dados.ativas || !dados.detalhesDoCiclo) {
        await controleNotificacoes.aplicar(dados).catch(avisarEmDev);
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
