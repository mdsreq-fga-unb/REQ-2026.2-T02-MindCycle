import { useEffect, useMemo, useState } from 'react';
import { Animated, Modal, StyleSheet, View } from 'react-native';

import { textos } from '@/textos';
import { Botao, Texto } from '@/ui/componentes';
import { cores, espaco, raio } from '@/ui/tema';

export type PraticaRespiracao = 'respiracao_478' | 'respiracao_lenta';

interface Fase {
  texto: string;
  duracao: number;
  escalaFinal: number;
  cor: string;
}

interface ConfigRespiracao {
  titulo: string;
  instrucoes: string;
  comecar: string;
  pular: string;
  ciclo: (atual: number, total: number) => string;
  pronto: string;
  mensagemConcluido: string;
  fases: Fase[];
  totalCiclos: number;
}

function configParaPratica(pratica: PraticaRespiracao): ConfigRespiracao {
  if (pratica === 'respiracao_478') {
    const t = textos.acolhimento.guiaRespiracao;
    return {
      titulo: t.titulo,
      instrucoes: t.instrucoes,
      comecar: t.comecar,
      pular: t.pular,
      ciclo: t.ciclo,
      pronto: t.pronto,
      mensagemConcluido: t.mensagemConcluido,
      totalCiclos: 4,
      fases: [
        { texto: t.inspire, duracao: 4000, escalaFinal: 1.6, cor: cores.rose  },
        { texto: t.segure,  duracao: 7000, escalaFinal: 1.6, cor: cores.lilac },
        { texto: t.expire,  duracao: 8000, escalaFinal: 1.0, cor: cores.coral },
      ],
    };
  }
  const t = textos.acolhimento.guiaRespiracaoLenta;
  return {
    titulo: t.titulo,
    instrucoes: t.instrucoes,
    comecar: t.comecar,
    pular: t.pular,
    ciclo: t.ciclo,
    pronto: t.pronto,
    mensagemConcluido: t.mensagemConcluido,
    totalCiclos: 5,
    fases: [
      { texto: t.inspire, duracao: 4000, escalaFinal: 1.6, cor: cores.rose  },
      { texto: t.expire,  duracao: 4000, escalaFinal: 1.0, cor: cores.coral },
    ],
  };
}

type Etapa = 'preparando' | 'em_progresso' | 'concluido';

export function GuiaRespiracao({
  pratica,
  visivel,
  onConcluir,
  onFechar,
}: {
  pratica: PraticaRespiracao;
  visivel: boolean;
  onConcluir: () => void;
  onFechar: () => void;
}) {
  const config = useMemo(() => configParaPratica(pratica), [pratica]);

  const [etapa, setEtapa]           = useState<Etapa>('preparando');
  const [faseAtual, setFaseAtual]   = useState(0);
  const [cicloAtual, setCicloAtual] = useState(1);
  const [escala]             = useState(() => new Animated.Value(1));
  const [opacidadeConcluido] = useState(() => new Animated.Value(0));

  // Ao fechar, volta os estados ao início (ajuste durante o render, sem efeito).
  const [visivelAnterior, setVisivelAnterior] = useState(visivel);
  if (visivel !== visivelAnterior) {
    setVisivelAnterior(visivel);
    if (!visivel) {
      setEtapa('preparando');
      setFaseAtual(0);
      setCicloAtual(1);
    }
  }

  useEffect(() => {
    if (!visivel) {
      escala.stopAnimation();
      opacidadeConcluido.stopAnimation();
      escala.setValue(1);
      opacidadeConcluido.setValue(0);
    }
  }, [visivel, escala, opacidadeConcluido]);

  function comecar() {
    setEtapa('em_progresso');
    correrFase(0, 1);
  }

  function correrFase(fase: number, ciclo: number) {
    const { duracao, escalaFinal } = config.fases[fase]!;
    setFaseAtual(fase);
    setCicloAtual(ciclo);

    Animated.timing(escala, {
      toValue: escalaFinal,
      duration: duracao,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) return;
      const proxFase  = (fase + 1) % config.fases.length;
      const proxCiclo = proxFase === 0 ? ciclo + 1 : ciclo;

      if (proxFase === 0 && proxCiclo > config.totalCiclos) {
        setEtapa('concluido');
        Animated.timing(opacidadeConcluido, {
          toValue: 1, duration: 500, useNativeDriver: true,
        }).start(() => setTimeout(onConcluir, 1500));
      } else {
        correrFase(proxFase, proxCiclo);
      }
    });
  }

  const corCirculo = config.fases[faseAtual]?.cor ?? cores.rose;

  return (
    <Modal visible={visivel} animationType="fade" transparent onRequestClose={onFechar}>
      <View style={styles.overlay}>

        {etapa === 'preparando' && (
          <View style={styles.caixa}>
            <Texto style={styles.titulo}>{config.titulo}</Texto>
            <Texto suave style={styles.centro}>{config.instrucoes}</Texto>
            <Botao titulo={config.comecar} onPress={comecar} />
            <Botao titulo={config.pular} variante="link" onPress={onFechar} />
          </View>
        )}

        {etapa === 'em_progresso' && (
          <View style={styles.caixa}>
            <Texto style={styles.contadorCiclo}>
              {config.ciclo(cicloAtual, config.totalCiclos)}
            </Texto>
            <View style={styles.areaCirculo}>
              <Animated.View
                style={[
                  styles.circulo,
                  { backgroundColor: corCirculo, transform: [{ scale: escala }] },
                ]}
              />
            </View>
            <Texto style={styles.textoFase}>{config.fases[faseAtual]?.texto}</Texto>
            <Botao titulo={config.pular} variante="link" onPress={onFechar} />
          </View>
        )}

        {etapa === 'concluido' && (
          <Animated.View style={[styles.caixa, { opacity: opacidadeConcluido }]}>
            <Texto style={styles.titulo}>{config.pronto}</Texto>
            <Texto suave style={styles.centro}>{config.mensagemConcluido}</Texto>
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
