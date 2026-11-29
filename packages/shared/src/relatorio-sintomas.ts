import { z } from 'zod';
import {
  SINTOMAS,
  type Checkin,
  type Intensidade,
  type Sintoma,
} from './checkin.js';
import { somarDias, type DataLocal } from './datas.js';

// HU35. O relatório de sintomas para levar a uma consulta: sai dos check-ins
// (HU04) da própria usuária, sem tabela nova. Ele conta DIAS, não registros:
// quem registra três vezes no dia não sente o sintoma três vezes mais. Num dia
// com vários registros, vale a maior intensidade dele.

/** Quantos dias, terminando hoje, o relatório cobre por padrão e no máximo. */
export const DIAS_PADRAO_RELATORIO = 90;
export const DIAS_MAXIMO_RELATORIO = 365;

/** Os períodos que o app oferece. */
export const PERIODOS_RELATORIO = [30, 90, 180] as const;

export const diasRelatorioSchema = z.coerce
  .number()
  .int()
  .min(1)
  .max(DIAS_MAXIMO_RELATORIO)
  .default(DIAS_PADRAO_RELATORIO);

export interface PeriodoRelatorio {
  de: DataLocal;
  ate: DataLocal;
}

/** Os `dias` dias de calendário que terminam em `hoje`, hoje incluído. */
export function periodoDoRelatorio(hoje: DataLocal, dias: number): PeriodoRelatorio {
  return { de: somarDias(hoje, -(dias - 1)), ate: hoje };
}

export type RegistroParaRelatorio = Pick<Checkin, 'dataLocal' | 'semSintomas' | 'sintomas'>;

export interface FrequenciaSintoma {
  sintoma: Sintoma;
  /** Em quantos dias do período o sintoma foi registrado. */
  dias: number;
  /** Desses dias, quantos tiveram cada intensidade (a maior do dia). Soma `dias`. */
  porIntensidade: Record<Intensidade, number>;
  primeiroDia: DataLocal;
  ultimoDia: DataLocal;
}

export interface RelatorioSintomas extends PeriodoRelatorio {
  /** Dias do período com pelo menos um registro. */
  diasComRegistro: number;
  /** Dias em que nenhum registro teve sintoma. */
  diasSemSintomas: number;
  /** Do mais frequente para o menos; empates na ordem da lista `SINTOMAS`. */
  sintomas: FrequenciaSintoma[];
}

export function montarRelatorioSintomas(
  registros: RegistroParaRelatorio[],
  periodo: PeriodoRelatorio,
): RelatorioSintomas {
  // Data -> sintoma -> maior intensidade do dia.
  const porDia = new Map<DataLocal, Map<Sintoma, Intensidade>>();
  for (const registro of registros) {
    if (registro.dataLocal < periodo.de || registro.dataLocal > periodo.ate) {
      continue;
    }
    const doDia = porDia.get(registro.dataLocal) ?? new Map<Sintoma, Intensidade>();
    porDia.set(registro.dataLocal, doDia);
    for (const { sintoma, intensidade } of registro.sintomas) {
      doDia.set(sintoma, Math.max(doDia.get(sintoma) ?? 1, intensidade) as Intensidade);
    }
  }

  const frequencias = new Map<Sintoma, FrequenciaSintoma>();
  let diasSemSintomas = 0;
  for (const data of [...porDia.keys()].sort()) {
    const doDia = porDia.get(data)!;
    if (doDia.size === 0) {
      diasSemSintomas += 1;
    }
    for (const [sintoma, intensidade] of doDia) {
      const atual = frequencias.get(sintoma) ?? {
        sintoma,
        dias: 0,
        porIntensidade: { 1: 0, 2: 0, 3: 0 },
        primeiroDia: data,
        ultimoDia: data,
      };
      atual.dias += 1;
      atual.porIntensidade[intensidade] += 1;
      atual.ultimoDia = data;
      frequencias.set(sintoma, atual);
    }
  }

  return {
    ...periodo,
    diasComRegistro: porDia.size,
    diasSemSintomas,
    sintomas: [...frequencias.values()].sort(
      (a, b) => b.dias - a.dias || SINTOMAS.indexOf(a.sintoma) - SINTOMAS.indexOf(b.sintoma),
    ),
  };
}
