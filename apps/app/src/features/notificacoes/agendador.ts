import * as Notifications from 'expo-notifications';
import type { NotificacaoComposta } from '@mindcycle/shared';

// HU29. A única porta do app para o agendador do sistema: o resto do código fala
// com esta interface, e os testes trocam a implementação por uma falsa.

/**
 * `pode-pedir`: o sistema ainda mostra o diálogo de permissão.
 * `bloqueada`: o sistema não mostra mais o diálogo (no Android, depois de recusas
 * ou do diálogo fechado algumas vezes); só as configurações do aparelho liberam.
 */
export type EstadoPermissao = 'concedida' | 'pode-pedir' | 'bloqueada';

/** Quando disparar: o instante exato fica com HU03/HU14; aqui vale qualquer data. */
export interface Gatilho {
  em: Date;
}

export interface Agendador {
  permissao(): Promise<EstadoPermissao>;
  pedirPermissao(): Promise<EstadoPermissao>;
  agendar(notificacao: NotificacaoComposta, gatilho: Gatilho): Promise<string>;
  /** Cancela todos os agendamentos deste aparelho. Não restaura nada depois. */
  cancelarTodos(): Promise<void>;
}

function paraEstado(status: Notifications.NotificationPermissionsStatus): EstadoPermissao {
  if (status.granted) {
    return 'concedida';
  }
  // Pedir de novo com canAskAgain falso volta "negada" na hora, sem diálogo.
  return status.canAskAgain ? 'pode-pedir' : 'bloqueada';
}

export const agendadorDoAparelho: Agendador = {
  permissao: async () => paraEstado(await Notifications.getPermissionsAsync()),
  pedirPermissao: async () => paraEstado(await Notifications.requestPermissionsAsync()),
  agendar: (notificacao, gatilho) =>
    Notifications.scheduleNotificationAsync({
      content: { title: notificacao.titulo, body: notificacao.corpo, data: notificacao.dados },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: gatilho.em },
    }),
  cancelarTodos: () => Notifications.cancelAllScheduledNotificationsAsync(),
};
