import { z } from 'zod';
import { SINTOMAS, sintomaSchema, type Sintoma } from './checkin.js';
import { FASES, type Fase } from './fases.js';
import { SINTOMAS_COMUNS_POR_FASE } from './sintomas-da-fase.js';

export const estimativaPorSintomasSchema = z
  .object({
    sintomas: z
      .array(sintomaSchema)
      .max(SINTOMAS.length)
      .refine((itens) => new Set(itens).size === itens.length, 'Sintomas repetidos.'),
  })
  .strict();
export type EstimativaPorSintomasDto = z.infer<typeof estimativaPorSintomasSchema>;

export type MotivoSemEstimativaSintomas =
  'sem_sintomas' | 'sem_associacao' | 'ambiguos' | 'contraditorios';

export type EstimativaPorSintomas = {
  experimental: true;
  modelo: 'hu08-compatibilidade-v2';
} & (
  | { sugerida: true; fase: Fase }
  | { sugerida: false; motivo: MotivoSemEstimativaSintomas; fasesCompativeis: Fase[] }
);

/**
 * HU08: simulação da equipe, NÃO um classificador clínico validado. Reutiliza o
 * rascunho da HU01, sem inventar pesos, probabilidades ou fase por ausência de
 * sintomas. Uma associação inversa não prova em que fase a pessoa está.
 */
export function estimarPorSintomas(sintomas: readonly Sintoma[]): EstimativaPorSintomas {
  const base = { experimental: true, modelo: 'hu08-compatibilidade-v2' } as const;
  const sem = (
    motivo: MotivoSemEstimativaSintomas,
    fasesCompativeis: Fase[],
  ): EstimativaPorSintomas => ({
    ...base,
    sugerida: false,
    motivo,
    fasesCompativeis,
  });
  if (!sintomas.length) return sem('sem_sintomas', []);
  const associacoes = sintomas.map((sintoma) =>
    FASES.filter((fase) =>
      (SINTOMAS_COMUNS_POR_FASE[fase] as readonly Sintoma[]).includes(sintoma),
    ),
  );
  // Sem associação no rascunho não significa associação comprovada às quatro:
  // significa apenas que o modelo não consegue excluir nenhuma delas.
  if (associacoes.some((fases) => !fases.length)) return sem('sem_associacao', [...FASES]);
  const comuns = FASES.filter((fase) => associacoes.every((fases) => fases.includes(fase)));
  if (!comuns.length)
    return sem(
      'contraditorios',
      FASES.filter((fase) => associacoes.some((fases) => fases.includes(fase))),
    );
  if (comuns.length > 1) return sem('ambiguos', comuns);
  return { ...base, sugerida: true, fase: comuns[0]! };
}
