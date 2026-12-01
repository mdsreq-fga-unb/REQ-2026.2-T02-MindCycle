import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { router } from 'expo-router';
import { dataLocal } from '@mindcycle/shared';

import { useCiclo } from '@/features/ciclo/consulta';
import { useRetrospectivaMensal } from '@/features/retrospectiva/consulta';
import { exportarRetrospectiva } from '@/features/retrospectiva/exportar-retrospectiva';
import { somarMeses, type MesAno } from '@/features/retrospectiva/historico';
import { RetrospectivaMensal } from '@/features/retrospectiva/retrospectiva-mensal';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Botao, Tela, Titulo } from '@/ui/componentes';
import { useMovimentoReduzido } from '@/ui/movimento';
import { Pressionavel } from '@/ui/pressionavel';
import { entradaNaDirecao } from '@/ui/transicoes';
import { espaco, papeis, sombra, tipos } from '@/ui/tema';

const t = textos.retrospectivaMensal;

function mesDeHoje(fuso: string): MesAno {
  const [ano, mes] = dataLocal(new Date(), fuso).split('-').map(Number);
  return { ano: ano!, mes: mes! };
}

function ChipDeMes({
  titulo,
  rotuloLido,
  desabilitado,
  onPress,
}: {
  titulo: string;
  rotuloLido: string;
  desabilitado?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressionavel
      accessibilityRole="button"
      accessibilityLabel={rotuloLido}
      accessibilityState={{ disabled: desabilitado }}
      disabled={desabilitado}
      onPress={onPress}
      style={[styles.chip, desabilitado && styles.chipDesabilitado]}>
      <Text style={styles.chipTexto}>{titulo}</Text>
    </Pressionavel>
  );
}

// HU23 e HU32. Abre por cima das abas, a partir da aba Conta. Uma tela só,
// rolando: primeiro o mês em números, depois cada seção, a comparação e a exportação.
export default function RetrospectivaMensalTela() {
  const { conta } = useSessao();
  const hoje = mesDeHoje(conta?.fuso ?? 'UTC');
  const [mes, setMes] = useState<MesAno>(hoje);
  const [direcao, setDirecao] = useState<1 | -1>(1);
  const reduzido = useMovimentoReduzido();
  const ciclo = useCiclo();
  const inicios = ciclo.data?.inicios.map((i) => i.data) ?? [];

  const anterior = somarMeses(mes, -1);
  const proximo = somarMeses(mes, 1);
  const ehMesAtual = mes.ano === hoje.ano && mes.mes === hoje.mes;

  // HU32: exporta o mesmo conteúdo da tela (vem do cache da retrospectiva).
  const query = useRetrospectivaMensal(mes.ano, mes.mes);
  const [exportando, setExportando] = useState(false);

  async function aoExportar() {
    if (!query.data) return;
    setExportando(true);
    try {
      await exportarRetrospectiva(mes.ano, mes.mes, query.data);
    } catch {
      Alert.alert(t.exportar.erro);
    } finally {
      setExportando(false);
    }
  }

  function irPara(alvo: MesAno, sentido: 1 | -1) {
    setDirecao(sentido);
    setMes(alvo);
  }

  return (
    <Tela noTopo>
      <View style={styles.navegacao}>
        <ChipDeMes
          titulo={t.anterior(anterior.mes)}
          rotuloLido={t.irPara(anterior.ano, anterior.mes)}
          onPress={() => irPara(anterior, -1)}
        />
        <ChipDeMes
          titulo={t.proximo(proximo.mes)}
          rotuloLido={t.irPara(proximo.ano, proximo.mes)}
          desabilitado={ehMesAtual}
          onPress={() => irPara(proximo, 1)}
        />
      </View>
      <View>
        <Text style={tipos.legenda}>{t.rotulo}</Text>
        <Titulo>{t.mes(mes.ano, mes.mes)}</Titulo>
      </View>

      <Animated.View key={`${mes.ano}-${mes.mes}`} entering={entradaNaDirecao(reduzido, direcao)}>
        <RetrospectivaMensal mes={mes} inicios={inicios} />
      </Animated.View>

      <Botao
        titulo={t.comparar}
        variante="secundario"
        onPress={() =>
          router.push({
            pathname: '/comparacao-mensal',
            params: { ano: String(mes.ano), mes: String(mes.mes) },
          })
        }
      />
      {query.isSuccess && query.data ? (
        <Botao
          titulo={t.exportar.botao}
          variante="secundario"
          carregando={exportando}
          onPress={() => void aoExportar()}
        />
      ) : null}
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
  navegacao: { flexDirection: 'row', justifyContent: 'space-between', gap: espaco.sm },
  chip: {
    minHeight: 44,
    paddingHorizontal: espaco.md,
    borderRadius: 999,
    justifyContent: 'center',
    backgroundColor: papeis.superficie,
    ...sombra.cartao,
  },
  chipDesabilitado: { opacity: 0.4 },
  chipTexto: { ...tipos.rotulo, color: papeis.acentoTexto },
});
