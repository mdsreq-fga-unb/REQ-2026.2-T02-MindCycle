import { formatarDataBr, type DataLocal } from '@mindcycle/shared';

import { textos } from '@/textos';

const DIA_MS = 86_400_000;
const emDias = (data: DataLocal) => Date.parse(`${data}T00:00:00Z`) / DIA_MS;

/** "hoje", "amanhã" ou "ontem" perto de `hoje`; fora disso, a data em DD/MM/AAAA. */
export function dataRelativa(data: DataLocal, hoje: DataLocal): string {
  const diferenca = emDias(data) - emDias(hoje);
  if (diferenca === 0) return textos.tarefas.relativa.hoje;
  if (diferenca === 1) return textos.tarefas.relativa.amanha;
  if (diferenca === -1) return textos.tarefas.relativa.ontem;
  return formatarDataBr(data);
}
