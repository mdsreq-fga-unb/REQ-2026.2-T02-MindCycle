import { FadeIn, FadeInDown, FadeInLeft, FadeInRight, FadeOut, LinearTransition } from 'react-native-reanimated';

import { curvaSuave, duracoes } from './movimento';

// Transições de estado: um bloco que aparece, some ou troca no lugar, para a tela
// não pular. Curtas (200 a 300 ms) e só com opacidade e deslocamento. Com
// "remover animações" ligado fica só o fade, que ainda explica a troca.

/** Entrada de um bloco que surge por mudança de estado: fade e 4 px subindo. */
export function entradaDeEstado(reduzido: boolean) {
  return reduzido
    ? FadeIn.duration(duracoes.rapida)
    : FadeInDown.withInitialValues({ opacity: 0, transform: [{ translateY: 4 }] })
        .duration(duracoes.rapida)
        .easing(curvaSuave);
}

/** Saída de um bloco: só fade, mais rápida que a entrada. */
export const saidaDeEstado = FadeOut.duration(150);

/** O resto da tela acompanha a mudança de altura em vez de pular. */
export function ajusteDeLayout(reduzido: boolean) {
  return reduzido ? undefined : LinearTransition.duration(duracoes.curta).easing(curvaSuave);
}

/** Entrada com direção, como um mês novo do calendário: vem do lado do toque. */
export function entradaNaDirecao(reduzido: boolean, direcao: 1 | -1) {
  if (reduzido) return FadeIn.duration(duracoes.rapida);
  const base = direcao === 1 ? FadeInRight : FadeInLeft;
  return base
    .withInitialValues({ opacity: 0, transform: [{ translateX: 16 * direcao }] })
    .duration(220)
    .easing(curvaSuave);
}
