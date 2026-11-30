import { type ReactNode, useEffect, useState } from 'react';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { CartaoMensagem } from "@/features/acolhimento/cartao-mensagem";
import { CartaoCheckin } from "@/features/checkin/cartao-checkin";
import { PlanoDoDia } from "@/features/plano-do-dia/plano-do-dia";
import { CartaoSobrecarga } from "@/features/sobrecarga/cartao-sobrecarga";
import { useCorDaFaseHoje } from '@/features/ciclo/cor-da-fase';
import { CabecalhoDaHoje } from '@/features/hoje/cabecalho-hoje';
import { useAtualizarTela } from '@/ui/atualizar-tela';
import { Tela } from "@/ui/componentes";
import { curvaSuave, duracoes, useMovimentoReduzido } from '@/ui/movimento';
import { ajusteDeLayout } from '@/ui/transicoes';

// Os cartões entram em sequência só na primeira vez que a aba monta na sessão, não
// a cada troca de aba. A marca mora no módulo, não em estado, para sobreviver ao
// desmonte da aba.
let jaEntrou = false;
const ATRASO_ENTRE_CARTOES_MS = 70;

function Entrada({ indice, animar, children }: { indice: number; animar: boolean; children: ReactNode }) {
  // Depois da entrada, um cartão que muda de altura empurra os de baixo sem pulo.
  const animarLayout = !useMovimentoReduzido();
  return (
    <Animated.View
      layout={ajusteDeLayout(!animarLayout)}
      entering={
        animar
          ? FadeInDown.withInitialValues({ opacity: 0, transform: [{ translateY: 12 }] })
              .duration(duracoes.entrada)
              .delay(ATRASO_ENTRE_CARTOES_MS * indice)
              .easing(curvaSuave)
          : undefined
      }>
      {children}
    </Animated.View>
  );
}

// A tela "Hoje": a sinalização de sobrecarga da HU02 no topo, ao alcance sem
// rolar (RNF04), a mensagem de acolhimento da HU22, o registro rápido da HU04 e
// as tarefas do dia da HU13. O reajuste pela disposição (HU15) entra nesta mesma lista.
export default function Hoje() {
  const corDaFase = useCorDaFaseHoje();
  const atualizar = useAtualizarTela();
  const reduzido = useMovimentoReduzido();
  // Decidido uma vez, na montagem; a marca só sobe depois, para o render não mutar o módulo.
  const [primeira] = useState(() => !jaEntrou);
  useEffect(() => {
    jaEntrou = true;
  }, []);
  const animar = primeira && !reduzido;
  return (
    <Tela naAba aoAtualizar={atualizar} fundo="mare" corDaFase={corDaFase}>
      <Entrada indice={0} animar={animar}>
        <CabecalhoDaHoje />
      </Entrada>
      {/* Sem o invólucro: o cartão some (null) enquanto carrega, e um invólucro vazio
          somaria um espaço a mais. Ele já aparece sozinho quando chega. */}
      <CartaoMensagem />
      <Entrada indice={1} animar={animar}>
        <CartaoSobrecarga />
      </Entrada>
      <Entrada indice={2} animar={animar}>
        <CartaoCheckin />
      </Entrada>
      <Entrada indice={3} animar={animar}>
        <PlanoDoDia />
      </Entrada>
    </Tela>
  );
}
