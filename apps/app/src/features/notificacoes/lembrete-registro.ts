import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  situacaoDoCiclo,
  type Ciclo,
  type ConteudoNotificacao,
  type SituacaoCiclo,
} from '@mindcycle/shared';

import { useCheckinsDoDia } from '@/features/checkin/consulta';
import { useCiclo } from '@/features/ciclo/consulta';
import { textos } from '@/textos';

import { avisarEmDev, controleNotificacoes, usePreferenciasNotificacao } from './consulta';
import { dataDoAparelho, HORAS_LEMBRETE, proximoDisparo } from './horario';

const t = textos.notificacoes.lembrete;

// HU03: lembretes às 12h e às 20h para registrar sintomas e disposição. Com
// registro feito no dia, os que faltam hoje não saem: ninguém é lembrado do que
// já fez. Cada horário é um aviso próprio, sempre com o próximo disparo agendado.

/** O identificador do lembrete de cada horário no agendador do sistema. */
export const idLembrete = (hora: number) => `lembrete-${hora}h`;

/**
 * O texto neutro não cita fase, sintomas nem disposição (RNF01). O com detalhes
 * só existe com a fase estimada para o dia do disparo, e diz que é estimativa.
 */
export function conteudoLembrete(situacao: SituacaoCiclo | null): ConteudoNotificacao {
  return {
    tipo: 'lembrete',
    neutro: { titulo: t.titulo, corpo: t.neutro },
    ...(situacao?.estimada && {
      comDetalhes: { titulo: t.titulo, corpo: t.comFase(situacao.fase) },
    }),
  };
}

/** A fase no dia do disparo, que pode ser amanhã: não a de quando o app abriu. */
function situacaoNoDia(ciclo: Ciclo | undefined, disparo: Date): SituacaoCiclo | null {
  if (!ciclo) {
    return null;
  }
  return situacaoDoCiclo({
    inicios: ciclo.inicios,
    perfil: ciclo.perfil,
    hoje: dataDoAparelho(disparo),
  });
}

/**
 * Reagenda o próximo lembrete ao abrir o app, ao voltar a ele e quando mudam as
 * preferências, os registros de hoje ou o ciclo. Agendar de novo substitui o
 * pendente (HU29), então o aviso sempre tem o texto e o dia certos.
 */
export function useAgendarLembrete(agora: () => Date = () => new Date()) {
  const { data: preferencias } = usePreferenciasNotificacao();
  const ativas = preferencias?.ativas ?? false;
  const checkins = useCheckinsDoDia({ enabled: ativas });
  const ciclo = useCiclo({ enabled: ativas });
  const voltas = useVoltasAoApp();

  useEffect(() => {
    // Desligadas, a sincronização da HU29 já cancelou o pendente.
    if (!preferencias?.ativas || checkins.isPending) {
      return;
    }
    // Sem a resposta dos registros, lembra: melhor um aviso a mais que nenhum.
    const registrouHoje = (checkins.data?.registros.length ?? 0) > 0;
    const instante = agora();
    for (const hora of HORAS_LEMBRETE) {
      const disparo = proximoDisparo(instante, hora, registrouHoje);
      controleNotificacoes
        .agendar(
          conteudoLembrete(situacaoNoDia(ciclo.data, disparo)),
          { em: disparo },
          preferencias,
          idLembrete(hora),
        )
        .catch(avisarEmDev);
    }
    // `agora` fica de fora: é o relógio, não um dado que muda o lembrete.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preferencias, checkins.isPending, checkins.data, ciclo.data, voltas]);
}

/** Conta as voltas ao app: de um dia para o outro, o próximo disparo muda. */
function useVoltasAoApp() {
  const [voltas, setVoltas] = useState(0);
  useEffect(() => {
    const ouvinte = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        setVoltas((n) => n + 1);
      }
    });
    return () => ouvinte.remove();
  }, []);
  return voltas;
}
