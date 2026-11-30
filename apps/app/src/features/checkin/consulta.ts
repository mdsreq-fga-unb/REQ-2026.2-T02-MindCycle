import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Checkin, CheckinsDoDia } from '@mindcycle/shared';

import { api } from '@/api/endpoints';
import { chavePlanoDoDia } from '@/features/plano-do-dia/consulta';

export const chaveCheckins = ['checkins'];
const chaveHoje = [...chaveCheckins, 'hoje'];
const chaveHistorico = [...chaveCheckins, 'historico'];
const chaveRelatorio = [...chaveCheckins, 'relatorio'];

export function useCheckinsDoDia({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: chaveHoje, queryFn: api.checkinsDeHoje, enabled });
}

export function useHistoricoCheckins() {
  return useQuery({ queryKey: chaveHistorico, queryFn: api.historicoCheckins });
}

/** HU35. Um registro novo ou corrigido invalida os relatórios de todos os períodos. */
export function useRelatorioSintomas(dias: number) {
  return useQuery({
    queryKey: [...chaveRelatorio, dias],
    queryFn: () => api.relatorioSintomas(dias),
  });
}

/**
 * Põe na tela o registro que a API acabou de devolver, sem esperar outra ida a
 * ela (RNF08). O mais recente do dia segue sendo o vigente, e a recomendação do
 * dia (HU13) é refeita com a disposição nova.
 */
export function useAplicarCheckin() {
  const queryClient = useQueryClient();
  return (checkin: Checkin, criado: boolean) => {
    queryClient.setQueryData<CheckinsDoDia>(chaveHoje, (atual) => {
      if (!atual) {
        return atual;
      }
      const existe = atual.registros.some((registro) => registro.id === checkin.id);
      if (!existe && !criado) {
        // Um registro de outro dia: nada muda em hoje.
        return atual;
      }
      const registros = existe
        ? atual.registros.map((registro) => (registro.id === checkin.id ? checkin : registro))
        : [checkin, ...atual.registros];
      return { vigente: registros[0] ?? null, registros };
    });
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: chaveHistorico }),
      queryClient.invalidateQueries({ queryKey: chaveRelatorio }),
      queryClient.invalidateQueries({ queryKey: chavePlanoDoDia }),
    ]);
  };
}
