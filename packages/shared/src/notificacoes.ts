import { z } from 'zod';

// HU29. Preferências globais por conta: valem em todos os aparelhos da usuária.
// Desligadas por padrão: nenhuma notificação sai sem a usuária pedir, e nenhuma
// mostra o ciclo sem ela escolher (RNF01).

export const preferenciasNotificacaoSchema = z.object({
  /** Desligada: nenhum lembrete (HU03) nem resumo (HU14) é agendado. */
  ativas: z.boolean(),
  /** Desligada: as notificações não mostram fase, sintomas nem disposição. */
  detalhesDoCiclo: z.boolean(),
});
export type PreferenciasNotificacaoDto = z.infer<typeof preferenciasNotificacaoSchema>;

export interface PreferenciasNotificacao extends PreferenciasNotificacaoDto {
  /** Instante da última mudança; nulo enquanto valem os padrões. */
  atualizadoEm: string | null;
}

export const PREFERENCIAS_NOTIFICACAO_PADRAO: PreferenciasNotificacaoDto = {
  ativas: false,
  detalhesDoCiclo: false,
};

/** Os envios que HU29 governa. */
export type TipoNotificacao = 'lembrete' | 'resumo';

export interface TextoNotificacao {
  titulo: string;
  corpo: string;
}

/**
 * O que um envio (HU03, HU14) quer mostrar. `neutro` nunca cita fase, sintomas
 * nem disposição; `comDetalhes` pode citar e só aparece com a preferência ligada.
 */
export interface ConteudoNotificacao {
  tipo: TipoNotificacao;
  neutro: TextoNotificacao;
  comDetalhes?: TextoNotificacao;
}

/** O que de fato vai ao sistema do aparelho. */
export interface NotificacaoComposta extends TextoNotificacao {
  /** Só o tipo: nenhum dado do ciclo viaja no payload, nem com detalhes ligados. */
  dados: { tipo: TipoNotificacao };
}

/**
 * Composição central (HU29, RNF01): todo envio passa por aqui. Devolve null com
 * as notificações desligadas; com os detalhes desligados, usa só o texto neutro.
 */
export function comporNotificacao(
  conteudo: ConteudoNotificacao,
  preferencias: PreferenciasNotificacaoDto,
): NotificacaoComposta | null {
  if (!preferencias.ativas) {
    return null;
  }
  const texto =
    preferencias.detalhesDoCiclo && conteudo.comDetalhes
      ? conteudo.comDetalhes
      : conteudo.neutro;
  return { titulo: texto.titulo, corpo: texto.corpo, dados: { tipo: conteudo.tipo } };
}
