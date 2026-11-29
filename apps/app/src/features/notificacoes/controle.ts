import {
  comporNotificacao,
  type ConteudoNotificacao,
  type PreferenciasNotificacaoDto,
} from '@mindcycle/shared';

import type { Agendador, Gatilho } from './agendador';

// HU29: a camada de controle que HU03 (lembrete) e HU14 (resumo) vão usar para
// agendar. Ela decide se agenda e o que aparece; quem chama só diz o conteúdo.

export type ResultadoAgendamento =
  | { agendada: true; id: string }
  | { agendada: false; motivo: 'desativadas' | 'sem-permissao' };

export function criarControleNotificacoes(agendador: Agendador) {
  return {
    /**
     * Agenda só com as notificações ligadas e a permissão concedida. A composição
     * central aplica a preferência de detalhes do ciclo (RNF01).
     */
    async agendar(
      conteudo: ConteudoNotificacao,
      gatilho: Gatilho,
      preferencias: PreferenciasNotificacaoDto,
    ): Promise<ResultadoAgendamento> {
      const composta = comporNotificacao(conteudo, preferencias);
      if (!composta) {
        return { agendada: false, motivo: 'desativadas' };
      }
      if ((await agendador.permissao()) !== 'concedida') {
        return { agendada: false, motivo: 'sem-permissao' };
      }
      return { agendada: true, id: await agendador.agendar(composta, gatilho) };
    },

    /**
     * Aplica as preferências vindas da API: desligadas, cancela o que houver neste
     * aparelho. Ligadas, não restaura avisos antigos: novos agendamentos virão.
     */
    async aplicar(preferencias: PreferenciasNotificacaoDto): Promise<void> {
      if (!preferencias.ativas) {
        await agendador.cancelarTodos();
      }
    },

    /** Ao sair da conta (RNF03): nada agendado para uma conta fica no aparelho. */
    async limpar(): Promise<void> {
      await agendador.cancelarTodos();
    },
  };
}

export type ControleNotificacoes = ReturnType<typeof criarControleNotificacoes>;
