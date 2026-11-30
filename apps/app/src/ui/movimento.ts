import { Easing, useReducedMotion, type WithSpringConfig } from 'react-native-reanimated';

// Base de movimento do app: tempos, curvas e molas que todas as animações usam.
// O tom é calmo (produto "no seu ritmo, sem culpa"): nada brusco nem festivo.

/** Durações em ms. */
export const duracoes = {
  toque: 80,
  /** Mudança de estado pequena: um aviso, um bloco trocando no lugar. */
  rapida: 200,
  curta: 300,
  odometro: 380,
  media: 450,
  entrada: 550,
  layout: 600,
  flor: 400,
  anel: 1100,
} as const;

/** Saída desacelerada, equivalente a cubic-bezier(.22, 1, .36, 1). */
export const curvaSuave = Easing.bezier(0.22, 1, 0.36, 1);

/** Volta do toque: mola com leve passagem do ponto. */
export const molaToque: WithSpringConfig = { damping: 12, stiffness: 260, mass: 0.8 };

/** Deslizes (indicadores, pílula): mola mais macia, passa pouco do ponto. */
export const molaSuave: WithSpringConfig = { damping: 16, stiffness: 140, mass: 1 };

/** Verdadeiro quando a pessoa ligou "remover animações" no aparelho. */
export function useMovimentoReduzido(): boolean {
  return useReducedMotion();
}
