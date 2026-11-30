import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, StyleSheet, View } from 'react-native';

import { textos } from '@/textos';
import { Botao, Texto } from '@/ui/componentes';
import { cores, espaco, raio } from '@/ui/tema';

const t = textos.acolhimento.guiaRespiracao;

// Práticas que abrem o guia interativo em vez do botão "Eu fiz!" direto.
export const PRATICAS_COM_GUIA = new Set(['respiracao_478'] as const);

type Etapa = 'preparando' | 'em_progresso' | 'concluido';

interface Fase {
  texto: string;
  duracao: number;  // ms
  escalaFinal: number;
  cor: string;
}

const FASES: Fase[] = [
  { texto: t.inspire, duracao: 4000, escalaFinal: 1.6, cor: cores.rose  },
  { texto: t.segure,  duracao: 7000, escalaFinal: 1.6, cor: cores.lilac },
  { texto: t.expire,  duracao: 8000, escalaFinal: 1.0, cor: cores.coral },
];

const TOTAL_CICLOS = 4;

/**
 * Guia animado da respiração 4-7-8 (Jerath et al., 2015).
 * Um círculo que respira guia cada fase; ao concluir os 4 ciclos chama
 * onConcluir, que registra a atividade e fecha o modal.
 */
export function GuiaRespiracao({
  visivel,
  onConcluir,
  onFechar,
}: {
  visivel: boolean;
  onConcluir: () => void;
  onFechar: () => void;
}) {
  const [etapa, setEtapa]         = useState<Etapa>('preparando');
  const [faseAtual, setFaseAtual] = useState(0);
  const [cicloAtual, setCicloAtual] = useState(1);
  const escala             = useRef(new Animated.Value(1)).current;
  const opacidadeConcluido = useRef(new Animated.Value(0)).current;

  // Reseta ao fechar para que, se reabrir, comece do início.
  useEffect(() => {
    if (!visivel) {
      escala.stopAnimation();
      setEtapa('preparando');
      setFaseAtual(0);
      setCicloAtual(1);
      escala.setValue(1);
      opacidadeConcluido.setValue(0);
    }
  }, [visivel, escala, opacidadeConcluido]);

  function comecar() {
    setEtapa('em_progresso');
    correrFase(0, 1);
  }

  function correrFase(fase: number, ciclo: number) {
    const { duracao, escalaFinal } = FASES[fase]!;
    setFaseAtual(fase);
    setCicloAtual(ciclo);

    Animated.timing(escala, {
      toValue: escalaFinal,
      duration: duracao,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;
      const proxFase  = (fase + 1) % FASES.length;
      const proxCiclo = proxFase === 0 ? ciclo + 1 : ciclo;

      if (proxFase === 0 && proxCiclo > TOTAL_CICLOS) {
        setEtapa('concluido');
        Animated.timing(opacidadeConcluido, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }).start(() => {
          setTimeout(onConcluir, 1500);
        });
      } else {
        correrFase(proxFase, proxCiclo);
      }
    });
  }

  const corCirculo = FASES[faseAtual]?.cor ?? cores.rose;

  return (
    <Modal visible={visivel} animationType="fade" transparent onRequestClose={onFechar}>
      <View style={styles.overlay}>

        {etapa === 'preparando' && (
          <View style={styles.caixa}>
            <Texto style={styles.titulo}>{t.titulo}</Texto>
            <Texto suave style={styles.centro}>{t.instrucoes}</Texto>
            <Botao titulo={t.comecar} onPress={comecar} />
            <Botao titulo={t.pular} variante="link" onPress={onFechar} />
          </View>
        )}

        {etapa === 'em_progresso' && (
          <View style={styles.caixa}>
            <Texto style={styles.contadorCiclo}>{t.ciclo(cicloAtual, TOTAL_CICLOS)}</Texto>
            <View style={styles.areaCirculo}>
              <Animated.View
                style={[
                  styles.circulo,
                  { backgroundColor: corCirculo, transform: [{ scale: escala }] },
                ]}
              />
            </View>
            <Texto style={styles.textoFase}>{FASES[faseAtual]?.texto}</Texto>
            <Botao titulo={t.pular} variante="link" onPress={onFechar} />
          </View>
        )}

        {etapa === 'concluido' && (
          <Animated.View style={[styles.caixa, { opacity: opacidadeConcluido }]}>
            <Texto style={styles.titulo}>{t.pronto}</Texto>
            <Texto suave style={styles.centro}>{t.mensagemConcluido}</Texto>
          </Animated.View>
        )}

      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(62,35,56,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: espaco.lg,
  },
  caixa: {
    backgroundColor: cores.ground,
    borderRadius: raio.cartao,
    padding: espaco.xl,
    gap: espaco.lg,
    alignItems: 'center',
    width: '100%',
  },
  titulo: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  centro: {
    textAlign: 'center',
  },
  contadorCiclo: {
    fontSize: 14,
    color: cores.inkSoft,
  },
  // Área maior que o círculo para absorver a expansão sem deslocar o layout.
  areaCirculo: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circulo: {
    width: 110,
    height: 110,
    borderRadius: 55,
    opacity: 0.80,
  },
  textoFase: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
    color: cores.plum,
  },
});
