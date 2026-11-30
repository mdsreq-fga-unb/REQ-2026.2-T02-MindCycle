import { z } from 'zod';
import { PRATICAS_ACOLHIMENTO, type PraticaAcolhimento } from './acolhimento.js';
import { SINTOMAS, type Intensidade, type Sintoma } from './checkin.js';
import { type Nivel } from './tarefas.js';
import { type DataLocal } from './datas.js';

// HU23. O conteúdo mensal que HU31 (comparação) e HU32 (exportação) reutilizam
// diretamente: nenhuma dessas histórias cria uma segunda definição.

/** Parâmetros de rota /:ano/:mes. */
export const retrospectivaParamsSchema = z.object({
  ano: z.coerce.number().int().min(2000).max(2100),
  mes: z.coerce.number().int().min(1).max(12),
});
export type RetrospectivaParams = z.infer<typeof retrospectivaParamsSchema>;

/** HU31: dois meses encerrados lado a lado. */
export interface ComparacaoDTO {
  a: RetrospectivaDTO;
  b: RetrospectivaDTO;
}

export interface DiaCheckinRetrospectiva {
  dataLocal: DataLocal;
  /** Disposição do vigente do dia (registro mais recente). */
  disposicao: Nivel;
  /** True quando o vigente do dia marcou "sem sintomas". */
  semSintomas: boolean;
  sintomas: { sintoma: Sintoma; intensidade: Intensidade }[];
}

export interface RetrospectivaDTO {
  ano: number;
  mes: number;
  /** null quando não há início de menstruação registrado no período. */
  ciclo: { inicios: DataLocal[] } | null;
  /**
   * null quando não há nenhum check-in no período.
   * `diasSemSintomas` distingue "registrou, sem sintomas" (CA1) de ausência de dados
   * (a seção inteira é null): dias sem check-in não aparecem nos registros.
   */
  checkins: {
    diasComRegistro: number;
    diasSemSintomas: number;
    registros: DiaCheckinRetrospectiva[];
  } | null;
  /** null quando não há tarefa concluída no período. */
  tarefas: {
    concluidas: number;
    lista: { titulo: string; concluidaEm: DataLocal }[];
  } | null;
  /** null quando não há atividade de acolhimento registrada no período. */
  atividades: {
    total: number;
    porPratica: { pratica: PraticaAcolhimento; vezes: number }[];
  } | null;
}

// ── Tipos de entrada para a função de domínio pura ───────────────────────────

export interface CheckinParaRetrospectiva {
  dataLocal: DataLocal;
  /** ISO timestamp para ordenar e encontrar o vigente do dia. */
  criadoEm: string;
  disposicao: Nivel;
  semSintomas: boolean;
  sintomas: { sintoma: Sintoma; intensidade: Intensidade }[];
}

export interface EntradaRetrospectiva {
  ano: number;
  mes: number;
  inicios: DataLocal[];
  checkins: CheckinParaRetrospectiva[];
  tarefas: { titulo: string; concluidaEm: DataLocal }[];
  atividades: { pratica: PraticaAcolhimento }[];
}

const IDS_PRATICAS = PRATICAS_ACOLHIMENTO.map((p) => p.id) as PraticaAcolhimento[];

/**
 * HU23: monta a retrospectiva mensal a partir dos dados brutos da usuária.
 * Retorna null nas seções sem nenhum dado no período (CA1).
 * Vigente do dia = registro mais recente: mesma regra da lista diária do app.
 */
export function montarRetrospectiva(entrada: EntradaRetrospectiva): RetrospectivaDTO {
  // ── Ciclo ────────────────────────────────────────────────────────────────
  const ciclo =
    entrada.inicios.length > 0 ? { inicios: [...entrada.inicios].sort() } : null;

  // ── Check-ins: um registro por dia (vigente = mais recente) ──────────────
  const checkins = (() => {
    if (entrada.checkins.length === 0) return null;

    const vigentePorDia = new Map<DataLocal, CheckinParaRetrospectiva>();
    for (const checkin of entrada.checkins) {
      const atual = vigentePorDia.get(checkin.dataLocal);
      if (!atual || checkin.criadoEm > atual.criadoEm) {
        vigentePorDia.set(checkin.dataLocal, checkin);
      }
    }

    let diasSemSintomas = 0;
    const registros: DiaCheckinRetrospectiva[] = [];

    for (const [data, vigente] of [...vigentePorDia.entries()].sort(([a], [b]) =>
      a.localeCompare(b),
    )) {
      if (vigente.semSintomas) diasSemSintomas++;
      registros.push({
        dataLocal: data,
        disposicao: vigente.disposicao,
        semSintomas: vigente.semSintomas,
        sintomas: [...vigente.sintomas].sort(
          (a, b) => SINTOMAS.indexOf(a.sintoma) - SINTOMAS.indexOf(b.sintoma),
        ),
      });
    }

    return { diasComRegistro: registros.length, diasSemSintomas, registros };
  })();

  // ── Tarefas ──────────────────────────────────────────────────────────────
  const tarefas =
    entrada.tarefas.length > 0
      ? {
          concluidas: entrada.tarefas.length,
          lista: [...entrada.tarefas].sort((a, b) =>
            a.concluidaEm.localeCompare(b.concluidaEm),
          ),
        }
      : null;

  // ── Atividades ───────────────────────────────────────────────────────────
  const atividades = (() => {
    if (entrada.atividades.length === 0) return null;

    const contagem = new Map<PraticaAcolhimento, number>();
    for (const { pratica } of entrada.atividades) {
      contagem.set(pratica, (contagem.get(pratica) ?? 0) + 1);
    }

    return {
      total: entrada.atividades.length,
      porPratica: IDS_PRATICAS.filter((id) => contagem.has(id)).map((pratica) => ({
        pratica,
        vezes: contagem.get(pratica)!,
      })),
    };
  })();

  return { ano: entrada.ano, mes: entrada.mes, ciclo, checkins, tarefas, atividades };
}
