import {
  comporNotificacao,
  type ConteudoNotificacao,
  type PreferenciasNotificacaoDto,
} from '@mindcycle/shared';

import type { Agendador, Gatilho } from './agendador';
import { idDoAviso, type RegistroNotificacoes } from './registro';

// HU29: a camada de controle que HU03 (lembrete) e HU14 (resumo) vão usar para
// agendar. Ela decide se agenda e o que aparece; quem chama só diz o conteúdo
// e o horário.

export type ResultadoAgendamento =
  | { agendada: true; id: string }
  | { agendada: false; motivo: 'desativadas' | 'sem-permissao' | 'aguardando-entrega' };

/**
 * Sem a permissão de alarme exato (negada por padrão no Android 14), o sistema
 * entrega o aviso com atraso de alguns minutos. Até este limite, um aviso vencido
 * e ainda pendente está só atrasado: substituí-lo o cancelaria antes de sair.
 */
export const ATRASO_TOLERADO_MS = 60 * 60 * 1000;

export function criarControleNotificacoes(
  agendador: Agendador,
  registro: RegistroNotificacoes,
  // Lê o relógio a cada chamada (e não guarda Date.now): os testes podem fixá-lo.
  agora: () => number = () => Date.now(),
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
    for (const aviso of avisos) {
      const id = idDoAviso(aviso);
      const instante = new Date(aviso.em);
      // Já disparou (ou foi cancelado fora do app): só sai do registro.
      if (!pendentes.has(id)) {
        await registro.remover(id);
        continue;
      }
      // Vencido e ainda não entregue: não dá para reagendar no passado. Se o
      // texto pode citar o ciclo e os detalhes foram desligados, cancela (RNF01).
      if (instante.getTime() <= agora()) {
        if (aviso.conteudo.comDetalhes && !preferencias.detalhesDoCiclo) {
          await agendador.cancelar(id);
          await registro.remover(id);
        }
        continue;
      }
      await agendador.cancelar(id);
      const composta = comporNotificacao(aviso.conteudo, preferencias);
      if (!composta) {
        await registro.remover(id);
        continue;
      }
      try {
        await agendador.agendar(composta, { em: instante }, id);
      } catch {
        await registro.remover(id);
      }
    }
  }

  /** O aviso deste id já venceu, há pouco, e o sistema ainda não o entregou. */
  async function atrasado(id: string): Promise<boolean> {
    const anterior = (await registro.ler()).find((aviso) => idDoAviso(aviso) === id);
    if (!anterior) {
      return false;
    }
    const vencidoHa = agora() - new Date(anterior.em).getTime();
    if (vencidoHa < 0 || vencidoHa > ATRASO_TOLERADO_MS) {
      return false;
    }
    return (await agendador.pendentes()).includes(id);
  }

  return {
    /**
     * Agenda só com as notificações ligadas e a permissão concedida. A composição
     * central aplica a preferência de detalhes do ciclo (RNF01). Um aviso por
     * identificador, que por padrão é o tipo: agendar de novo o mesmo
     * identificador substitui o anterior. A HU03 passa um por horário. Um aviso
     * vencido que o sistema ainda não entregou fica como está (`ATRASO_TOLERADO_MS`),
     * a menos que quem chama peça para substituí-lo: o lembrete de registro faz
     * isso quando o dia já tem registro, porque ele não deve mais sair.
     */
    agendar: (
      conteudo: ConteudoNotificacao,
      gatilho: Gatilho,
      preferencias: PreferenciasNotificacaoDto,
      id: string = conteudo.tipo,
      { substituirAtrasado = false }: { substituirAtrasado?: boolean } = {},
    ): Promise<ResultadoAgendamento> =>
      emFila(async () => {
        const composta = comporNotificacao(conteudo, preferencias);
        if (!composta) {
          return { agendada: false, motivo: 'desativadas' };
        }
        if ((await agendador.permissao()) !== 'concedida') {
          return { agendada: false, motivo: 'sem-permissao' };
        }
        if (!substituirAtrasado && (await atrasado(id))) {
          return { agendada: false, motivo: 'aguardando-entrega' };
        }
        await agendador.cancelar(id);
        // Registra antes de agendar: um aviso fora do registro não seria
        // recomposto se a preferência mudasse depois.
        await registro.guardar({ id, conteudo, em: gatilho.em.toISOString() });
        try {
          await agendador.agendar(composta, gatilho, id);
        } catch (erro) {
          await registro.remover(id);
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
