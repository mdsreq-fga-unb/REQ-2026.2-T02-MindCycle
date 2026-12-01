import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { PIN_DIGITOS, type Pin } from '@mindcycle/shared';

import { textos } from '@/textos';

import {
  BotaoApagarPin,
  MarcadoresPin,
  useRetornoPin,
  useSequenciaPin,
  type RetornoPin,
} from './pin-comum';
import { Pressionavel } from './pressionavel';
import { cores, espaco, raio } from './tema';

// Alvos de pelo menos 56 dp, maiores que os 44 do mínimo, para o teclado ser
// confortável com o polegar.
const LARGURA_TECLA = 80;
const ALTURA_TECLA = 64;

const linhas = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [0]] as const;

type Props = {
  /** Chamada no 4º dígito, com a sequência de dígitos de 0 a 9. */
  aoCompletar: (pin: Pin) => void;
  /** Ignora toques, por exemplo enquanto o servidor confere o PIN. */
  desabilitado?: boolean;
  /** Resultado da conferência: no erro o teclado balança e os marcadores esvaziam. */
  retorno?: RetornoPin;
  /** Chamada ao fim da animação de acerto. */
  aoTerminarAcerto?: () => void;
};

// PIN numérico: o mesmo contrato do PinPetalas, num teclado de 0 a 9. Os
// dígitos digitados não aparecem na tela, só os marcadores.
export function PinNumerico({ aoCompletar, desabilitado, retorno, aoTerminarAcerto }: Props) {
  // Depois de um acerto, toques ficam ignorados até a tela seguir.
  const acerto = retorno?.tipo === 'acerto';
  const { toques, adicionar, apagarUltimo, zerar, podeApagar } = useSequenciaPin(
    PIN_DIGITOS,
    aoCompletar,
    desabilitado || acerto,
  );
  // No teclado o acerto não gira: só o balanço do erro e o fim da animação importam.
  const { estilo } = useRetornoPin({ retorno, aoTerminarAcerto, zerar, girar: false });

  return (
    <View style={styles.bloco}>
      <MarcadoresPin toques={toques} total={PIN_DIGITOS} />
      <Animated.View accessibilityLabel={textos.pin.numerico.teclado} style={[styles.teclado, estilo]}>
        {linhas.map((linha) => (
          <View key={linha[0]} style={styles.linha}>
            {linha.map((digito) => (
              <Pressionavel
                key={digito}
                escalaPressionado={0.94}
                accessibilityRole="button"
                accessibilityLabel={textos.pin.numerico.digito(digito)}
                accessibilityState={{ disabled: desabilitado }}
                disabled={desabilitado}
                onPress={() => adicionar(digito)}
                style={[styles.tecla, desabilitado && styles.desabilitada]}>
                <Text style={styles.digito}>{digito}</Text>
              </Pressionavel>
            ))}
          </View>
        ))}
      </Animated.View>
      <BotaoApagarPin
        rotulo={textos.pin.numerico.apagar}
        ativo={podeApagar}
        onPress={apagarUltimo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bloco: { alignItems: 'center', gap: espaco.lg },
  teclado: { gap: espaco.md },
  linha: { flexDirection: 'row', justifyContent: 'center', gap: espaco.md },
  tecla: {
    width: LARGURA_TECLA,
    height: ALTURA_TECLA,
    borderRadius: raio.campo,
    borderWidth: 1,
    borderColor: cores.plum,
    backgroundColor: cores.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digito: { fontSize: 28, fontWeight: '700', color: cores.ink },
  desabilitada: { opacity: 0.6 },
});
