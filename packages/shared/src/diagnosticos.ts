import { z } from 'zod';

// HU34. Só para a usuária consultar ao acompanhar os sintomas: nenhuma regra
// do app lê estes dados, e o app não sugere nem infere diagnóstico algum.

/** Limite de sanidade: cabe "Síndrome dos ovários policísticos". */
export const NOME_DIAGNOSTICO_MAXIMO = 80;

export const registroDiagnosticoSchema = z
  .object({ nome: z.string().trim().min(1).max(NOME_DIAGNOSTICO_MAXIMO) })
  .strict();
export type RegistroDiagnosticoDto = z.infer<typeof registroDiagnosticoSchema>;

export interface Diagnostico {
  id: string;
  nome: string;
  criadoEm: string;
}

/**
 * A chave que impede registrar o mesmo diagnóstico duas vezes: "Hipertensão" e
 * "hipertensao" são o mesmo. Ignora maiúsculas, acentos e espaços repetidos.
 */
export function normalizarNomeDiagnostico(nome: string): string {
  return nome
    .trim()
    .replace(/\s+/g, ' ')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('pt-BR');
}
