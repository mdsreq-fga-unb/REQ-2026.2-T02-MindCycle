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
  /** Agenda com o identificador dado; quem chama cancela antes um anterior de mesmo id. */
  agendar(notificacao: NotificacaoComposta, gatilho: Gatilho, id: string): Promise<string>;
  /** Cancela um agendamento; sem efeito se ele já disparou ou não existe. */
  cancelar(id: string): Promise<void>;
  /** Identificadores dos agendamentos que ainda não dispararam. */
  pendentes(): Promise<string[]>;
  /** Cancela todos os agendamentos deste aparelho. Não restaura nada depois. */
  cancelarTodos(): Promise<void>;
  /**
   * Avisa quando um aviso é entregue com o app aberto, com o tipo dele. Com o app
   * em segundo plano ou fechado, o sistema entrega sem acordar o JavaScript.
   * Devolve a função que para de ouvir.
   */
  aoEntregar(ouvinte: (tipo: string | undefined) => void): () => void;
}

function paraEstado(status: Notifications.NotificationPermissionsStatus): EstadoPermissao {
  if (status.granted) {
    return 'concedida';
  }
  // Pedir de novo com canAskAgain falso volta "negada" na hora, sem diálogo.
  return status.canAskAgain ? 'pode-pedir' : 'bloqueada';
}

/**
 * HU03, HU14: com o app aberto, o aviso aparece como com ele fechado, sem som
 * nem contador no ícone. O texto já vem composto com a preferência da conta.
 */
export function mostrarAvisosComAppAberto() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export const agendadorDoAparelho: Agendador = {
  permissao: async () => paraEstado(await Notifications.getPermissionsAsync()),
  pedirPermissao: async () => paraEstado(await Notifications.requestPermissionsAsync()),
  agendar: (notificacao, gatilho, id) =>
    Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: notificacao.titulo, body: notificacao.corpo, data: notificacao.dados },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: gatilho.em },
    }),
  cancelar: (id) => Notifications.cancelScheduledNotificationAsync(id),
  pendentes: async () =>
    (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier),
  cancelarTodos: () => Notifications.cancelAllScheduledNotificationsAsync(),
  aoEntregar: (ouvinte) => {
    const inscricao = Notifications.addNotificationReceivedListener((notificacao) => {
      const tipo = notificacao.request.content.data?.tipo;
      ouvinte(typeof tipo === 'string' ? tipo : undefined);
    });
    return () => inscricao.remove();
  },
};
