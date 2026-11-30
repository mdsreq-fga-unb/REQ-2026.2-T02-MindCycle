import type { DataLocal } from '@mindcycle/shared';

// HU03 e HU14: os avisos diários saem em horário fixo, no fuso do aparelho.
// Cada abertura do app agenda só o próximo disparo, com o texto daquele dia.

/** Lembrete de registro (HU03): um no meio do dia e outro à noite. */
export const HORAS_LEMBRETE = [12, 20] as const;
/** Resumo do dia (HU14): um de manhã e outro no fim da tarde. */
export const HORAS_RESUMO = [10, 18] as const;

/**
 * O próximo disparo na hora dada: hoje, se ainda não passou, ou amanhã. Com
 * `pularHoje`, sempre amanhã. O `Date` local segue o fuso do aparelho, e somar
 * um dia pelo calendário acerta a virada de mês e o horário de verão.
 */
export function proximoDisparo(agora: Date, hora: number, pularHoje = false): Date {
  const disparo = new Date(agora);
  disparo.setHours(hora, 0, 0, 0);
  if (pularHoje || disparo.getTime() <= agora.getTime()) {
    disparo.setDate(disparo.getDate() + 1);
  }
  return disparo;
}

/** A data do instante no calendário do aparelho, para a fase e as tarefas do dia. */
export function dataDoAparelho(instante: Date): DataLocal {
  const mes = String(instante.getMonth() + 1).padStart(2, '0');
  const dia = String(instante.getDate()).padStart(2, '0');
  return `${instante.getFullYear()}-${mes}-${dia}`;
}
