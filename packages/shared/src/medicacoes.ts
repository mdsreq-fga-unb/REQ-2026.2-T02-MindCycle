import { z } from 'zod';

// HU30. Só para a usuária consultar quando precisar informar o uso de
// medicação: nenhuma regra do app lê estes dados.

export const USOS_MEDICACAO = ['diario', 'esporadico'] as const;
export const usoMedicacaoSchema = z.enum(USOS_MEDICACAO);
export type UsoMedicacao = z.infer<typeof usoMedicacaoSchema>;

/** Limite de sanidade: cabe nome comercial com dosagem ("Losartana 50 mg"). */
export const NOME_MEDICACAO_MAXIMO = 80;

/** Cadastrar e alterar usam o mesmo corpo: a alteração troca nome e uso. */
export const cadastroMedicacaoSchema = z
  .object({
    nome: z.string().trim().min(1).max(NOME_MEDICACAO_MAXIMO),
    uso: usoMedicacaoSchema,
  })
  .strict();
export type CadastroMedicacaoDto = z.infer<typeof cadastroMedicacaoSchema>;

export interface Medicacao {
  id: string;
  nome: string;
  uso: UsoMedicacao;
  criadaEm: string;
}
