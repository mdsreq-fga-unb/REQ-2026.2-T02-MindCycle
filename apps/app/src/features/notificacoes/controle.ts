import {
  comporNotificacao,
  type ConteudoNotificacao,
  type PreferenciasNotificacaoDto,
} from '@mindcycle/shared';

import type { Agendador, Gatilho } from './agendador';
import type { RegistroNotificacoes } from './registro';

// HU29: a camada de controle que HU03 (lembrete) e HU14 (resumo) vão usar para
// agendar. Ela decide se agenda e o que aparece; quem chama só diz o conteúdo
// e o horário.

export type ResultadoAgendamento =
  | { agendada: true; id: string }
  | { agendada: false; motivo: 'desativadas' | 'sem-permissao' };

export function criarControleNotificacoes(
  agendador: Agendador,
  registro: RegistroNotificacoes,
  agora: () => number = Date.now,
) {
  // Uma operação por vez: a sincronização e um toque na tela podem chegar juntos,
  // e uma recomposição pela metade deixaria um aviso com o texto antigo.
  let fila: Promise<unknown> = Promise.resolve();
  function emFila<T>(operacao: () => Promise<T>): Promise<T> {
    const resultado = fila.then(operacao);
    fila = resultado.catch(() => {});
    return resultado;
  }

  async function limparTudo() {
    await agendador.cancelarTodos();
    await registro.limpar();
  }

  /**
   * Reescreve os avisos pendentes com a preferência atual (RNF01). Um aviso que
   * não puder ser reagendado é cancelado: sem ele é melhor que com o ciclo à vista.
   */
  async function recompor(preferencias: PreferenciasNotificacaoDto) {
    const avisos = await registro.ler();
    if (!avisos.length) {
      return;
    }
    const pendentes = new Set(await agendador.pendentes());
    for (const { conteudo, em } of avisos) {
      const id = conteudo.tipo;
      const instante = new Date(em);
      // Já disparou (ou foi cancelado fora do app): só sai do registro.
      if (!pendentes.has(id) || instante.getTime() <= agora()) {
        await registro.remover(conteudo.tipo);
        continue;
      }
      await agendador.cancelar(id);
      const composta = comporNotificacao(conteudo, preferencias);
      if (!composta) {
        await registro.remover(conteudo.tipo);
        continue;
      }
      try {
        await agendador.agendar(composta, { em: instante }, id);
      } catch {
        await registro.remover(conteudo.tipo);
      }
    }
  }

  return {
    /**
     * Agenda só com as notificações ligadas e a permissão concedida. A composição
     * central aplica a preferência de detalhes do ciclo (RNF01). Um aviso por
     * tipo: agendar de novo o mesmo tipo substitui o anterior.
     */
    agendar: (
      conteudo: ConteudoNotificacao,
      gatilho: Gatilho,
      preferencias: PreferenciasNotificacaoDto,
    ): Promise<ResultadoAgendamento> =>
      emFila(async () => {
        const composta = comporNotificacao(conteudo, preferencias);
        if (!composta) {
          return { agendada: false, motivo: 'desativadas' };
        }
        if ((await agendador.permissao()) !== 'concedida') {
          return { agendada: false, motivo: 'sem-permissao' };
        }
        const id = conteudo.tipo;
        await agendador.cancelar(id);
        // Registra antes de agendar: um aviso fora do registro não seria
        // recomposto se a preferência mudasse depois.
        await registro.guardar({ conteudo, em: gatilho.em.toISOString() });
        try {
          await agendador.agendar(composta, gatilho, id);
        } catch (erro) {
          await registro.remover(conteudo.tipo);
          throw erro;
        }
        return { agendada: true, id };
      }),

    /**
     * Aplica as preferências (vindas da API ou de um toque na tela). Desligadas,
     * cancela tudo neste aparelho e não restaura depois. Ligadas, reescreve os
     * avisos pendentes com ou sem as informações do ciclo.
     */
    aplicar: (preferencias: PreferenciasNotificacaoDto): Promise<void> =>
      emFila(() => (preferencias.ativas ? recompor(preferencias) : limparTudo())),

    /** Ao sair da conta (RNF03): nada agendado para uma conta fica no aparelho. */
    limpar: (): Promise<void> => emFila(limparTudo),
  };
}

export type ControleNotificacoes = ReturnType<typeof criarControleNotificacoes>;
