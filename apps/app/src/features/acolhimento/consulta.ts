import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  favoritasDaLista,
  type AtividadesFavoritas,
  type DataLocal,
  type PraticaAcolhimento,
} from '@mindcycle/shared';

import { api } from '@/api/endpoints';

export const chaveAcolhimento = ['acolhimento'];
const chaveSugestoes = [...chaveAcolhimento, 'sugestoes'];
const chaveMensagem = [...chaveAcolhimento, 'mensagem'];
const chaveFavoritas = [...chaveAcolhimento, 'favoritas'];
export const chaveAtividades = [...chaveAcolhimento, 'atividades'];

/**
 * HU21: as sugestões de hoje. Sem staleTime de propósito — com o app aberto na
 * virada da meia-noite, a volta para a aba busca o dia novo em vez de manter as
 * sugestões de ontem na tela.
 */
export function useSugestoesAcolhimento() {
  return useQuery({ queryKey: chaveSugestoes, queryFn: api.sugestoesAcolhimento });
}

/** HU33: as práticas que a usuária guardou como favoritas. */
export function useFavoritasAcolhimento() {
  return useQuery({ queryKey: chaveFavoritas, queryFn: api.favoritasAcolhimento });
}

/**
 * HU33: marca ou desmarca uma favorita. A marcação aparece na hora (a cache
 * muda antes da resposta) e volta atrás se a API não gravar; com a resposta, a
 * cache fica com a lista que a API guardou.
 */
export function useAlternarFavorita() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ pratica, marcar }: { pratica: PraticaAcolhimento; marcar: boolean }) =>
      marcar ? api.marcarFavorita(pratica) : api.desmarcarFavorita(pratica),
    onMutate: async ({ pratica, marcar }) => {
      await queryClient.cancelQueries({ queryKey: chaveFavoritas });
      const anterior = queryClient.getQueryData<AtividadesFavoritas>(chaveFavoritas);
      const ids = (anterior?.favoritas ?? [])
        .map((favorita) => favorita.id)
        .filter((id) => id !== pratica);
      queryClient.setQueryData<AtividadesFavoritas>(chaveFavoritas, {
        favoritas: favoritasDaLista(marcar ? [...ids, pratica] : ids),
      });
      return { anterior };
    },
    onError: (_erro, _variaveis, contexto) => {
      if (contexto?.anterior) {
        queryClient.setQueryData(chaveFavoritas, contexto.anterior);
      }
    },
    onSuccess: (lista) => {
      queryClient.setQueryData(chaveFavoritas, lista);
    },
  });
}

/**
 * HU22: a mensagem de acolhimento de hoje. Sem staleTime para buscar o dia
 * atual ao reabrir ou voltar ao app; não há atualização automática à meia-noite.
 */
export function useMensagemAcolhimento() {
  return useQuery({ queryKey: chaveMensagem, queryFn: api.mensagemAcolhimento });
}

/**
 * HU24: atividades realizadas no dia informado (padrão: hoje).
 * Sem staleTime para refletir alterações de outra sessão ao voltar para a aba.
 */
export function useAtividadesDoDia(dataLocal?: DataLocal) {
  return useQuery({
    queryKey: [...chaveAtividades, dataLocal ?? 'hoje'],
    queryFn: () => api.atividadesDeHoje(dataLocal),
  });
}

/** HU24: registra uma prática e invalida o cache do dia correspondente. */
export function useRegistrarAtividade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.registrarAtividade,
    onSuccess: (atividade) => {
      void queryClient.invalidateQueries({
        queryKey: [...chaveAtividades, atividade.dataLocal],
      });
      void queryClient.invalidateQueries({
        queryKey: [...chaveAtividades, 'hoje'],
      });
    },
  });
}

/** HU24 CA3: remove um registro e invalida o cache. */
export function useRemoverAtividade() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.removerAtividade,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: chaveAtividades });
    },
  });
}
