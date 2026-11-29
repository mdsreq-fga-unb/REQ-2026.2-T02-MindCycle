import type { ComponentType } from 'react';

import { MiniaturaAcolhimento } from './miniatura-acolhimento';
import { MiniaturaCiclo } from './miniatura-ciclo';
import { MiniaturaConta } from './miniatura-conta';
import { MiniaturaHoje } from './miniatura-hoje';
import { MiniaturaTarefas } from './miniatura-tarefas';
import type { IdPonto, PropsMiniatura } from './moldura';

export type { IdPonto, PropsMiniatura };

/** A prévia de cada ponto da apresentação, pela aba que ele explica. */
export const miniaturas: Record<IdPonto, ComponentType<PropsMiniatura>> = {
  hoje: MiniaturaHoje,
  ciclo: MiniaturaCiclo,
  tarefas: MiniaturaTarefas,
  acolhimento: MiniaturaAcolhimento,
  conta: MiniaturaConta,
};
