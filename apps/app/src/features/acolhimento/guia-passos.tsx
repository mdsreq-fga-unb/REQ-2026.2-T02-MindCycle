import { useEffect, useMemo, useState } from 'react';
import { Animated, Modal, StyleSheet, View } from 'react-native';

import { textos } from '@/textos';
import { Botao, Texto } from '@/ui/componentes';
import { cores, espaco, raio } from '@/ui/tema';

export type PraticaComPassos = 'scan_corporal' | 'relaxamento_progressivo' | 'autocompaixao';

interface Passo {
  texto: string;
  duracao: number;
  destaque?: boolean;
}

interface ConfigPassos {
  titulo: string;
  instrucoes: string;
  comecar: string;
  pular: string;
  pronto: string;
  mensagemConcluido: string;
  passos: Passo[];
}

// Durações em ms para cada passo do scan corporal.
const DURACOES_SCAN = [10000, 35000, 35000, 35000, 35000, 30000, 30000, 10000];

function configParaPratica(pratica: PraticaComPassos): ConfigPassos {
  const t = textos.acolhimento;

  if (pratica === 'scan_corporal') {
    const g = t.guiaScanCorporal;
    return {
      titulo: g.titulo,
      instrucoes: g.instrucoes,
      comecar: g.comecar,
      pular: g.pular,
      pronto: g.pronto,
      mensagemConcluido: g.mensagemConcluido,
      passos: g.passos.map((texto, i) => ({
        texto,
        duracao: DURACOES_SCAN[i] ?? 30000,
      })),
    };
  }

  if (pratica === 'relaxamento_progressivo') {
    const g = t.guiaRelaxamentoProgressivo;
    const passos: Passo[] = [];
    for (const grupo of g.grupos) {
      passos.push({ texto: `${g.contraia}\n${grupo}`, duracao: 5000, destaque: true });
      passos.push({ texto: g.solte, duracao: 15000 });
    }
    return {
      titulo: g.titulo,
      instrucoes: g.instrucoes,
      comecar: g.comecar,
      pular: g.pular,
      pronto: g.pronto,
      mensagemConcluido: g.mensagemConcluido,
      passos,
    };
  }

  // autocompaixao
  const g = t.guiaAutocompaixao;
  return {
    titulo: g.titulo,
    instrucoes: g.instrucoes,
    comecar: g.comecar,
    pular: g.pular,
    pronto: g.pronto,
    mensagemConcluido: g.mensagemConcluido,
    passos: g.frases.map((texto) => ({ texto, duracao: 15000 })),
  };
}

type Etapa = 'preparando' | 'em_progresso' | 'concluido';

export function GuiaPassos({
  pratica,
  visivel,
  onConcluir,
  onFechar,
}: {
  pratica: PraticaComPassos;
  visivel: boolean;
  onConcluir: () => void;
  onFechar: () => void;
}) {
  const config = useMemo(() => configParaPratica(pratica), [pratica]);

  const [etapa, setEtapa]           = useState<Etapa>('preparando');
  const [passoAtual, setPassoAtual] = useState(0);
  const [progresso]          = useState(() => new Animated.Value(0));
  const [opacidadeConcluido] = useState(() => new Animated.Value(0));

  // Ao fechar, volta os estados ao início (ajuste durante o render, sem efeito).
  const [visivelAnterior, setVisivelAnterior] = useState(visivel);
  if (visivel !== visivelAnterior) {
    setVisivelAnterior(visivel);
    if (!visivel) {
      setEtapa('preparando');
      setPassoAtual(0);
    }
  }

  useEffect(() => {
    if (!visivel) {
      progresso.stopAnimation();
      opacidadeConcluido.stopAnimation();
      progresso.setValue(0);
      opacidadeConcluido.setValue(0);
    }
  }, [visivel, progresso, opacidadeConcluido]);

  // Anima a barra de progresso durante cada passo e avança ao terminar.
  useEffect(() => {
    if (etapa !== 'em_progresso') return;
    const passo = config.passos[passoAtual];
    if (!passo) return;

    progresso.setValue(0);
    Animated.timing(progresso, {
      toValue: 1,
      duration: passo.duracao,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!finished) return;
      const proximo = passoAtual + 1;
      if (proximo >= config.passos.length) {
        setEtapa('concluido');
      } else {
        setPassoAtual(proximo);
      }
    });

    return () => { progresso.stopAnimation(); };
  }, [etapa, passoAtual, config, progresso]);

  // Fade in da tela de conclusão e auto-fechamento.
  useEffect(() => {
    if (etapa !== 'concluido') return;
    opacidadeConcluido.setValue(0);
    Animated.timing(opacidadeConcluido, {
      toValue: 1, duration: 500, useNativeDriver: true,
    }).start(() => setTimeout(onConcluir, 1500));

    return () => { opacidadeConcluido.stopAnimation(); };
  }, [etapa, onConcluir, opacidadeConcluido]);

  const passo = config.passos[passoAtual];
  const larguraBarra = progresso.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Modal visible={visivel} animationType="fade" transparent onRequestClose={onFechar}>
      <View style={styles.overlay}>

        {etapa === 'preparando' && (
          <View style={styles.caixa}>
            <Texto style={styles.titulo}>{config.titulo}</Texto>
            <Texto suave style={styles.centro}>{config.instrucoes}</Texto>
            <Botao titulo={config.comecar} onPress={() => setEtapa('em_progresso')} />
            <Botao titulo={config.pular} variante="link" onPress={onFechar} />
          </View>
        )}

        {etapa === 'em_progresso' && passo && (
          <View style={styles.caixa}>
            <Texto style={styles.contadorPasso}>
              {`${passoAtual + 1} / ${config.passos.length}`}
            </Texto>
            <View style={styles.barraFundo}>
              <Animated.View style={[styles.barraProgresso, { width: larguraBarra }]} />
            </View>
            <View style={[styles.areaTexto, passo.destaque && styles.areaDestaque]}>
              <Texto style={[styles.textoPassso, passo.destaque && styles.textoDestaque]}>
                {passo.texto}
              </Texto>
            </View>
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
  contadorPasso: {
    fontSize: 14,
    color: cores.inkSoft,
  },
  barraFundo: {
    width: '100%',
    height: 4,
    backgroundColor: cores.blush,
    borderRadius: 2,
    overflow: 'hidden',
  },
  barraProgresso: {
    height: 4,
    backgroundColor: cores.rose,
    borderRadius: 2,
  },
  areaTexto: {
    width: '100%',
    padding: espaco.lg,
    borderRadius: raio.campo,
    backgroundColor: cores.blush,
    minHeight: 110,
    justifyContent: 'center',
    alignItems: 'center',
  },
  areaDestaque: {
    backgroundColor: cores.rose + '22',
    borderWidth: 1,
    borderColor: cores.rose,
  },
  textoPassso: {
    fontSize: 18,
    textAlign: 'center',
    lineHeight: 26,
  },
  textoDestaque: {
    fontWeight: '700',
    color: cores.plum,
    fontSize: 20,
  },
});
