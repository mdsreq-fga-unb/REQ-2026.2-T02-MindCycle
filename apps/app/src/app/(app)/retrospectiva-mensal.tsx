import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { dataLocal } from '@mindcycle/shared';

import { exportarRetrospectiva } from '@/features/retrospectiva/exportar-retrospectiva';
import { useRetrospectivaMensal } from '@/features/retrospectiva/consulta';
import { RetrospectivaMensal } from '@/features/retrospectiva/retrospectiva-mensal';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { cores, espaco } from '@/ui/tema';

const t = textos.retrospectivaMensal;

function mesAtual(fuso: string): { ano: number; mes: number } {
  const hoje = dataLocal(new Date(), fuso);
  const [ano, mes] = hoje.split('-').map(Number);
  return { ano: ano!, mes: mes! };
}

// Lua crescente + florinhas + pontos espalhados nas cores da marca.
// A lua é desenhada com dois arcos (círculo externo r=28, interno r=22,
// centros em x=160 e x=169) cujos pontos de interseção calculados ficam
// em aproximadamente (181, 27) e (181, 63).
function IlustracaoMes() {
  const [respiro] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(respiro, { toValue: 1.04, duration: 2400, useNativeDriver: true }),
        Animated.timing(respiro, { toValue: 1, duration: 2400, useNativeDriver: true }),
      ]),
    ).start();
  }, [respiro]);

  return (
    <Animated.View style={{ transform: [{ scale: respiro }] }}>
      <Svg width="100%" height={90} viewBox="0 0 320 90">
        {/* fundos suaves */}
        <Circle cx="160" cy="45" r="42" fill={cores.blush} />
        <Circle cx="135" cy="38" r="28" fill={cores.rose} opacity={0.13} />
        <Circle cx="185" cy="38" r="28" fill={cores.lilac} opacity={0.13} />

        {/* lua crescente abrindo para a direita */}
        <Path
          d="M 181 27 A 28 28 0 1 0 181 63 A 22 22 0 0 1 181 27 Z"
          fill={cores.lilac}
          opacity={0.6}
        />

        {/* pontos espalhados */}
        <Circle cx="48"  cy="18" r="6"   fill={cores.rose}  opacity={0.68} />
        <Circle cx="268" cy="16" r="5"   fill={cores.lilac} opacity={0.62} />
        <Circle cx="38"  cy="68" r="4"   fill={cores.coral} opacity={0.72} />
        <Circle cx="280" cy="72" r="6"   fill={cores.rose}  opacity={0.48} />
        <Circle cx="82"  cy="7"  r="3"   fill={cores.lilac} opacity={0.52} />
        <Circle cx="232" cy="8"  r="4"   fill={cores.coral} opacity={0.58} />
        <Circle cx="18"  cy="45" r="4.5" fill={cores.rose}  opacity={0.26} />
        <Circle cx="302" cy="45" r="4.5" fill={cores.lilac} opacity={0.26} />

        {/* florinhas de quatro pétalas */}
        <Ellipse cx="65"  cy="74" rx="5"   ry="2.5" fill={cores.coral} opacity={0.65} />
        <Ellipse cx="65"  cy="74" rx="2.5" ry="5"   fill={cores.coral} opacity={0.65} />
        <Ellipse cx="250" cy="76" rx="5"   ry="2.5" fill={cores.rose}  opacity={0.58} />
        <Ellipse cx="250" cy="76" rx="2.5" ry="5"   fill={cores.rose}  opacity={0.58} />
      </Svg>
    </Animated.View>
  );
}

// HU23 + HU32. Abre por cima das abas, a partir da aba Conta.
export default function RetrospectivasMensalTela() {
  const { conta } = useSessao();
  const fuso = conta?.fuso ?? 'UTC';

  const { ano: anoAtual, mes: mesAtualNum } = mesAtual(fuso);
  const [ano, setAno] = useState(anoAtual);
  const [mes, setMes] = useState(mesAtualNum);

  const query = useRetrospectivaMensal(ano, mes);
  const [exportando, setExportando] = useState(false);

  const ehMesAtual = ano === anoAtual && mes === mesAtualNum;

  const [conteudoX]       = useState(() => new Animated.Value(0));
  const [conteudoOpacity] = useState(() => new Animated.Value(1));
  const [escalaAnterior]  = useState(() => new Animated.Value(1));
  const [escalaProximo]   = useState(() => new Animated.Value(1));

  async function aoExportar() {
    if (!query.data) return;
    setExportando(true);
    try {
      await exportarRetrospectiva(ano, mes, query.data);
    } catch {
      Alert.alert(t.exportar.erro);
    } finally {
      setExportando(false);
    }
  }

  function navegar(direcao: 'anterior' | 'proximo') {
    const saidaX  = direcao === 'anterior' ? 50 : -50;
    const entradaX = direcao === 'anterior' ? -50 : 50;
    const escala  = direcao === 'anterior' ? escalaAnterior : escalaProximo;

    // bounce no botão pressionado
    Animated.sequence([
      Animated.timing(escala, { toValue: 0.80, duration: 80, useNativeDriver: true }),
      Animated.spring(escala, { toValue: 1, stiffness: 320, damping: 10, useNativeDriver: true }),
    ]).start();

    // slide + fade out → atualiza estado → slide + fade in
    Animated.parallel([
      Animated.timing(conteudoX,       { toValue: saidaX, duration: 160, useNativeDriver: true }),
      Animated.timing(conteudoOpacity, { toValue: 0,      duration: 160, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (!finished) return;

      if (direcao === 'anterior') {
        setMes((m) => { if (m === 1) { setAno((a) => a - 1); return 12; } return m - 1; });
      } else {
        setMes((m) => { if (m === 12) { setAno((a) => a + 1); return 1; } return m + 1; });
      }

      conteudoX.setValue(entradaX);
      conteudoOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(conteudoX,       { toValue: 0, duration: 220, useNativeDriver: true }),
        Animated.timing(conteudoOpacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    });
  }

  return (
    <Tela noTopo>
      <Titulo>{t.titulo}</Titulo>
      <Texto suave>{t.subtitulo}</Texto>

      <IlustracaoMes />

      <View style={styles.navegacao}>
        <Animated.View style={{ transform: [{ scale: escalaAnterior }] }}>
          <Botao titulo={t.mesAnterior} variante="link" onPress={() => navegar('anterior')} />
        </Animated.View>

        <Texto style={styles.labelMes}>{t.mes(ano, mes)}</Texto>

        <Animated.View style={{ transform: [{ scale: escalaProximo }] }}>
          <Botao
            titulo={t.proximoMes}
            variante="link"
            desabilitado={ehMesAtual}
            onPress={() => navegar('proximo')}
          />
        </Animated.View>
      </View>

      <Animated.View
        style={{ transform: [{ translateX: conteudoX }], opacity: conteudoOpacity }}
      >
        <RetrospectivaMensal ano={ano} mes={mes} />
      </Animated.View>

      {query.isSuccess && query.data && (
        <Botao
          titulo={t.exportar.botao}
          variante="secundario"
          desabilitado={exportando}
          onPress={() => void aoExportar()}
        />
      )}

      <Botao titulo={t.voltar} variante="link" onPress={voltar} />
    </Tela>
  );
}

function voltar() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/conta');
  }
}

const styles = StyleSheet.create({
  navegacao: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaco.sm,
  },
  labelMes: { fontWeight: '600', textAlign: 'center', flex: 1 },
});
