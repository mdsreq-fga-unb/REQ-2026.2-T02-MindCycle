import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { dataLocal } from '@mindcycle/shared';

import { RetrospectivaMensal } from '@/features/retrospectiva/retrospectiva-mensal';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { espaco } from '@/ui/tema';

const t = textos.retrospectivaMensal;

function mesAtual(fuso: string): { ano: number; mes: number } {
  const hoje = dataLocal(new Date(), fuso);
  const [ano, mes] = hoje.split('-').map(Number);
  return { ano: ano!, mes: mes! };
}

// HU23. Abre por cima das abas, a partir da aba Conta.
export default function RetrospectivasMensalTela() {
  const { conta } = useSessao();
  const fuso = conta?.fuso ?? 'UTC';

  const { ano: anoAtual, mes: mesAtualNum } = mesAtual(fuso);
  const [ano, setAno] = useState(anoAtual);
  const [mes, setMes] = useState(mesAtualNum);

  const ehMesAtual = ano === anoAtual && mes === mesAtualNum;

  function irParaMesAnterior() {
    if (mes === 1) {
      setAno((a) => a - 1);
      setMes(12);
    } else {
      setMes((m) => m - 1);
    }
  }

  function irParaProximoMes() {
    if (mes === 12) {
      setAno((a) => a + 1);
      setMes(1);
    } else {
      setMes((m) => m + 1);
    }
  }

  return (
    <Tela noTopo>
      <Titulo>{t.titulo}</Titulo>
      <Texto suave>{t.subtitulo}</Texto>

      <View style={styles.navegacao}>
        <Botao
          titulo={t.mesAnterior}
          variante="link"
          onPress={irParaMesAnterior}
        />
        <Texto style={styles.labelMes}>{t.mes(ano, mes)}</Texto>
        <Botao
          titulo={t.proximoMes}
          variante="link"
          desabilitado={ehMesAtual}
          onPress={irParaProximoMes}
        />
      </View>

      <RetrospectivaMensal ano={ano} mes={mes} />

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
