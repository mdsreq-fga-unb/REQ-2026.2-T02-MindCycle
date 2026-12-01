import { useEffect } from 'react';
import type { ConteudoNotificacao, DataLocal, SituacaoCiclo, Tarefa } from '@mindcycle/shared';

import { useCiclo } from '@/features/ciclo/consulta';
import { useTarefas } from '@/features/tarefas/consulta';
import { textos } from '@/textos';

import { situacaoNoDia, useVoltasAoApp } from './avisos-diarios';
import { avisarEmDev, controleNotificacoes, usePreferenciasNotificacao } from './consulta';
import { dataDoAparelho, HORAS_RESUMO, proximoDisparo } from './horario';

const t = textos.notificacoes.resumo;

// HU14: o resumo do que está previsto para o dia, às 10h e às 18h. Cada horário
// é um aviso próprio, sempre com o próximo disparo agendado e refeito quando as
// tarefas mudam, para listar as do dia como estão.

/** O identificador do resumo de cada horário no agendador do sistema. */
export const idResumo = (hora: number) => `resumo-${hora}h`;

const comparar = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * As tarefas previstas para o dia: as abertas com data planejada até ele, as
 * atrasadas incluídas, como no plano do dia (HU13, `recomendar` na API). A ordem
 * é só a do desempate de lá: prazo mais próximo, prioridade maior, energia menor
 * e cadastro mais antigo. Os grupos do plano dependem da disposição do dia, que
 * o resumo não usa, então com disposição baixa as duas ordens podem divergir.
 */
export function tarefasPrevistas(tarefas: readonly Tarefa[], dia: DataLocal): Tarefa[] {
  return tarefas
    .filter((tarefa) => tarefa.concluidaEm === null && tarefa.dataPlanejada <= dia)
    .sort(
      (a, b) =>
        comparar(a.prazo, b.prazo) ||
        b.prioridade - a.prioridade ||
        a.energia - b.energia ||
        comparar(a.criadaEm, b.criadaEm) ||
        comparar(a.id, b.id),
    );
}

/**
 * Lista todas as tarefas do dia (critério da HU14). O texto neutro não cita
 * fase, sintomas nem disposição (RNF01); o com detalhes só existe com a fase
 * estimada para o dia do disparo, e diz que é estimativa.
 */
export function conteudoResumo(
  tarefas: readonly Tarefa[],
  situacao: SituacaoCiclo | null,
): ConteudoNotificacao {
  const corpo = tarefas.length
    ? t.tarefas(tarefas.map((tarefa) => tarefa.titulo))
    : t.semTarefas;
  return {
    tipo: 'resumo',
    neutro: { titulo: t.titulo, corpo },
    ...(situacao?.estimada && {
      comDetalhes: { titulo: t.titulo, corpo: t.comFase(situacao.fase, corpo) },
    }),
  };
}

/**
 * Reagenda o próximo resumo de cada horário ao abrir o app, ao voltar a ele e
 * quando mudam as preferências, as tarefas ou o ciclo. Agendar de novo substitui
 * o pendente (HU29): cadastrar, concluir, adiar ou o reajuste (HU15) refazem a
 * lista do resumo que ainda não saiu.
 */
export function useAgendarResumo(agora: () => Date = () => new Date()) {
  const { data: preferencias } = usePreferenciasNotificacao();
  const ativas = preferencias?.ativas ?? false;
  const tarefas = useTarefas(false, { enabled: ativas });
  const ciclo = useCiclo({ enabled: ativas });
  const voltas = useVoltasAoApp();

  useEffect(() => {
    // Desligadas, a sincronização da HU29 já cancelou os pendentes. Sem a lista
    // de tarefas, não agenda: um resumo incompleto não serve (HU14). Com a
    // consulta em erro, a lista é a do cache, que pode ter tarefas concluídas
    // em outro aparelho ou faltar as novas: o resumo pendente fica como estava
    // até a lista voltar.
    if (!preferencias?.ativas || !tarefas.data || tarefas.isError) {
      return;
    }
    const instante = agora();
    for (const hora of HORAS_RESUMO) {
      const disparo = proximoDisparo(instante, hora);
      const doDia = tarefasPrevistas(tarefas.data, dataDoAparelho(disparo));
      controleNotificacoes
        .agendar(
          conteudoResumo(doDia, situacaoNoDia(ciclo.data, disparo)),
          { em: disparo },
          preferencias,
          idResumo(hora),
        )
        .catch(avisarEmDev);
    }
    // `agora` fica de fora: é o relógio, não um dado que muda o resumo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferencias, tarefas.data, tarefas.isError, ciclo.data, voltas]);
}
