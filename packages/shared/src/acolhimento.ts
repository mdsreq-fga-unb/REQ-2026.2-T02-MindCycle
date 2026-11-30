import { z } from 'zod';
import { diasEntre, dataLocalSchema, type DataLocal } from './datas.js';

// HU21. O que torna uma sugestão válida é ela apresentar uma prática BREVE de
// autocuidado, e "breve" aqui é um limite de verdade, não uma intenção: nenhuma
// prática passa de DURACAO_MAXIMA_PRATICA_MINUTOS, e um teste cobra isso da lista. Assim o
// critério de aceite não depende de alguém reler a lista a cada mudança.

/**
 * Teto da duração de uma prática, em minutos. É a definição operacional de
 * "breve" do RF21: acima disso a atividade deixa de caber numa pausa e passa a
 * parecer mais uma cobrança na rotina da usuária.
 */
export const DURACAO_MAXIMA_PRATICA_MINUTOS = 10;

/** Quantas sugestões o dia oferece. Poucas, para a escolha não virar peso. */
export const SUGESTOES_POR_DIA = 3;

// Práticas com embasamento em revisões sistemáticas e ensaios clínicos — ver
// docs/qualidade/hu21-sugestoes-acolhimento.md para as referências completas.
// Os ids são estáveis (gravados no banco); rótulos e descrições ficam em
// textos.ts. Toda duração deve ficar dentro do teto DURACAO_MAXIMA_PRATICA_MINUTOS.
export const PRATICAS_ACOLHIMENTO = [
  // ── Já existentes ──────────────────────────────────────────────────────────
  { id: 'respiracao_lenta',         duracaoMinutos: 3  },
  { id: 'alongamento_curto',        duracaoMinutos: 5  },
  { id: 'pausa_sem_tela',           duracaoMinutos: 5  },
  { id: 'beber_agua',               duracaoMinutos: 1  },
  { id: 'caminhada_curta',          duracaoMinutos: 10 },
  { id: 'musica_calma',             duracaoMinutos: 5  },
  { id: 'anotar_tres_coisas',       duracaoMinutos: 5  },
  { id: 'compressa_morna',          duracaoMinutos: 10 },
  // ── Novas (embasadas) ──────────────────────────────────────────────────────
  { id: 'respiracao_478',           duracaoMinutos: 4  }, // Jerath et al., 2015
  { id: 'automassagem_abdominal',   duracaoMinutos: 5  }, // Kim et al., 2018
  { id: 'postura_legs_up',          duracaoMinutos: 5  }, // Yang & Kim, 2016
  { id: 'scan_corporal',            duracaoMinutos: 5  }, // Kabat-Zinn, MBSR
  { id: 'cha_de_ervas',             duracaoMinutos: 5  }, // Rahnama et al., 2012
  { id: 'escrita_expressiva',       duracaoMinutos: 10 }, // Pennebaker, 1997
  { id: 'autocompaixao',            duracaoMinutos: 5  }, // Neff & Germer, 2013
  { id: 'relaxamento_progressivo',  duracaoMinutos: 8  }, // Jacobson, 1938
  { id: 'olhar_pela_janela',        duracaoMinutos: 5  }, // Kaplan, 1995
  { id: 'movimento_livre',          duracaoMinutos: 5  }, // Koch et al., 2019
] as const;

export type PraticaAcolhimento = (typeof PRATICAS_ACOLHIMENTO)[number]['id'];

export interface SugestaoAcolhimento {
  id: PraticaAcolhimento;
  /** Sempre entre 1 e DURACAO_MAXIMA_PRATICA_MINUTOS. */
  duracaoMinutos: number;
}

export interface SugestoesDoDia {
  /** O dia da usuária a que estas sugestões pertencem. */
  dataLocal: DataLocal;
  sugestoes: SugestaoAcolhimento[];
}

// Data de referência da rotação. Qualquer data serve: ela só ancora a contagem
// de dias, e mudá-la só desloca quais práticas caem em qual dia.
const EPOCA: DataLocal = '2026-01-01';

/**
 * As sugestões do dia, sempre as mesmas para a mesma data: a usuária que abre a
 * aba de novo encontra o que já tinha visto, e o teste não precisa de sorteio.
 *
 * A janela anda SUGESTOES_POR_DIA práticas por dia, então dias seguidos não
 * repetem sugestão enquanto a lista tiver mais que uma janela, e com o tempo
 * todas as práticas aparecem.
 */
export function sugestoesDoDia(
  data: DataLocal,
  quantidade: number = SUGESTOES_POR_DIA,
): SugestaoAcolhimento[] {
  const total = PRATICAS_ACOLHIMENTO.length;
  const quantas = Math.min(Math.max(quantidade, 0), total);
  // diasEntre é negativo antes da época: o resto volta a ser positivo aqui.
  const passo = diasEntre(EPOCA, data) * quantas;
  const inicio = ((passo % total) + total) % total;
  return Array.from(
    { length: quantas },
    (_, i) => PRATICAS_ACOLHIMENTO[(inicio + i) % total]!,
  );
}

// HU33. A usuária marca as práticas de que gosta, e a marcação fica guardada na
// conta dela. Só o id é gravado: a duração e os textos continuam vindo da lista
// acima, então trocar a lista não deixa favorita com duração antiga.

const IDS_PRATICAS = PRATICAS_ACOLHIMENTO.map((pratica) => pratica.id) as [
  PraticaAcolhimento,
  ...PraticaAcolhimento[],
];

/** Id de prática aceito pela API ao marcar ou desmarcar uma favorita. */
export const praticaAcolhimentoSchema = z.enum(IDS_PRATICAS);

export interface AtividadesFavoritas {
  /** Na ordem de PRATICAS_ACOLHIMENTO, sem repetição. */
  favoritas: SugestaoAcolhimento[];
}

/**
 * As práticas favoritas na ordem da lista, com a duração de cada uma. Um id que
 * saiu da lista (ela é provisória, #78) é ignorado em vez de virar erro.
 */
export function favoritasDaLista(
  ids: readonly string[],
): SugestaoAcolhimento[] {
  const marcadas = new Set(ids);
  return PRATICAS_ACOLHIMENTO.filter((pratica) => marcadas.has(pratica.id)).map(
    (pratica) => ({ id: pratica.id, duracaoMinutos: pratica.duracaoMinutos }),
  );
}

// HU22. Lista provisória de mensagens de acolhimento (pendência da #77 com a
// cliente). Os ids são estáveis e os textos moram em textos.ts do app, onde um
// teste de tela garante que nenhuma mensagem usa linguagem de cobrança ou culpa.
export const MENSAGENS_ACOLHIMENTO = [
  'ritmo_proprio',
  'descanso_legitimo',
  'dia_de_cada_vez',
  'gentileza_consigo',
  'pausa_permitida',
  'seu_tempo_basta',
  'acolher_o_corpo',
  'sem_comparacoes',
] as const;

export type MensagemAcolhimentoId = (typeof MENSAGENS_ACOLHIMENTO)[number];

export interface MensagemAcolhimentoDoDia {
  /** O dia da usuária a que esta mensagem pertence. */
  dataLocal: DataLocal;
  id: MensagemAcolhimentoId;
}

/**
 * HU22: a mensagem de acolhimento do dia, determinística para a mesma data
 * local (reabrir o app no mesmo dia mantém a mesma mensagem) e diferente em
 * dias seguidos.
 */
export function mensagemDoDia(data: DataLocal): MensagemAcolhimentoId {
  const total = MENSAGENS_ACOLHIMENTO.length;
  const passo = diasEntre(EPOCA, data);
  const indice = ((passo % total) + total) % total;
  return MENSAGENS_ACOLHIMENTO[indice]!;
}

// ── HU24 ──────────────────────────────────────────────────────────────────────

/**
 * Corpo do POST para registrar que a usuária realizou uma prática.
 * `dataLocal` é informado pelo app (pode ser o dia atual ou um dia anterior);
 * datas futuras são rejeitadas pela API.
 */
export const registroAtividadeSchema = z.object({
  pratica: praticaAcolhimentoSchema,
  dataLocal: dataLocalSchema,
});
export type RegistroAtividadeDto = z.infer<typeof registroAtividadeSchema>;

/** Uma realização de prática de acolhimento registrada pela usuária. */
export interface AtividadeAcolhimento {
  id: string;
  pratica: PraticaAcolhimento;
  dataLocal: DataLocal;
  registradoEm: string;
}
