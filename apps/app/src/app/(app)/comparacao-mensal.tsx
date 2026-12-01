import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { dataLocal } from '@mindcycle/shared';

import { useCiclo } from '@/features/ciclo/consulta';
import {
  CORES_DOS_MESES,
  ComparacaoMensal,
  nomeDoMes,
} from '@/features/retrospectiva/comparacao-mensal';
import { chaveDoMes, mesmoMes, somarMeses, type MesAno } from '@/features/retrospectiva/historico';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { Pressionavel } from '@/ui/pressionavel';
import { cores, espaco, papeis, sombra, tipos } from '@/ui/tema';

const t = textos.comparacaoMensal;

/** Até quantos meses cabem lado a lado; com menos de dois não há comparação. */
const MAXIMO_DE_MESES = 4;
const MINIMO_DE_MESES = 2;

function mesDeHoje(fuso: string): MesAno {
  const [ano, mes] = dataLocal(new Date(), fuso).split('-').map(Number);
  return { ano: ano!, mes: mes! };
}

const ordenar = (meses: MesAno[]) => [...meses].sort((a, b) => chaveDoMes(a) - chaveDoMes(b));

/** A folha que abre por cima da tela: a grade dos meses de um ano. */
function FolhaDeMeses({
  visivel,
  escolhidos,
  hoje,
  aoEscolher,
  aoFechar,
}: {
  visivel: boolean;
  escolhidos: MesAno[];
  hoje: MesAno;
  aoEscolher: (mes: MesAno) => void;
  aoFechar: () => void;
}) {
  const [ano, setAno] = useState(hoje.ano);
  return (
    <Modal visible={visivel} transparent animationType="slide" onRequestClose={aoFechar}>
      <Pressable style={styles.veu} onPress={aoFechar} accessibilityLabel={t.folha.fechar} />
      <View style={styles.folha}>
        <Text accessibilityRole="header" style={tipos.cartao}>
          {t.folha.titulo}
        </Text>
        <Text style={tipos.legenda}>{t.folha.dica}</Text>
        <View style={styles.anos}>
          <Botao titulo="‹" rotuloAcessivel={t.folha.anoAnterior} variante="link" onPress={() => setAno((a) => a - 1)} />
          <Text style={tipos.rotulo}>{ano}</Text>
          <Botao
            titulo="›"
            rotuloAcessivel={t.folha.proximoAno}
            variante="link"
            desabilitado={ano >= hoje.ano}
            onPress={() => setAno((a) => a + 1)}
          />
        </View>
        <View style={styles.grade}>
          {Array.from({ length: 12 }, (_, i) => {
            const mes = { ano, mes: i + 1 };
            const nome = t.mes(mes.ano, mes.mes);
            const escolhido = escolhidos.some((e) => mesmoMes(e, mes));
            // O mês atual ainda não terminou (HU23: só meses encerrados).
            const futuro = chaveDoMes(mes) >= chaveDoMes(hoje);
            const indisponivel = escolhido || futuro;
            return (
              <Pressionavel
                key={i}
                accessibilityRole="button"
                accessibilityLabel={
                  escolhido ? t.folha.escolhido(nome) : futuro ? t.folha.futuro(nome) : nome
                }
                accessibilityState={{ disabled: indisponivel, selected: escolhido }}
                disabled={indisponivel}
                onPress={() => aoEscolher(mes)}
                style={[styles.celula, escolhido && styles.celulaEscolhida, futuro && styles.celulaFutura]}>
                <Text style={[styles.celulaTexto, escolhido && styles.celulaTextoEscolhida]}>
                  {t.nomeMes(mes.mes).slice(0, 3).toLowerCase()}
                </Text>
              </Pressionavel>
            );
          })}
        </View>
        <Botao titulo={t.folha.fechar} variante="link" onPress={aoFechar} />
      </View>
    </Modal>
  );
}

// HU31. Abre pela aba Conta ou pela retrospectiva (que manda o mês dela).
export default function ComparacaoMensalTela() {
  const { conta } = useSessao();
  const hoje = mesDeHoje(conta?.fuso ?? 'UTC');
  const params = useLocalSearchParams<{ ano?: string; mes?: string }>();
  const ciclo = useCiclo();
  const inicios = ciclo.data?.inicios.map((i) => i.data) ?? [];

  // Vindo da retrospectiva: aquele mês e o anterior. Senão, os dois últimos encerrados.
  const [meses, setMeses] = useState<MesAno[]>(() => {
    const vindo = params.ano && params.mes ? { ano: Number(params.ano), mes: Number(params.mes) } : null;
    const ultimo = vindo && chaveDoMes(vindo) < chaveDoMes(hoje) ? vindo : somarMeses(hoje, -1);
    return [somarMeses(ultimo, -1), ultimo];
  });
  const [folhaAberta, setFolhaAberta] = useState(false);
  const anosDiferentes = new Set(meses.map((m) => m.ano)).size > 1;

  function adicionar(mes: MesAno) {
    setMeses((atuais) => ordenar([...atuais, mes]).slice(-MAXIMO_DE_MESES));
    setFolhaAberta(false);
  }

  return (
    <Tela noTopo>
      <View>
        <Text style={tipos.legenda}>{t.rotulo}</Text>
        <Titulo>{t.titulo}</Titulo>
      </View>
      <Texto suave>{t.subtitulo}</Texto>

      <View style={styles.chips}>
        {meses.map((m, i) => {
          const nome = nomeDoMes(m, anosDiferentes);
          const podeTirar = meses.length > MINIMO_DE_MESES;
          return (
            <View key={`${m.ano}-${m.mes}`} style={styles.chip}>
              <View style={[styles.amostra, { backgroundColor: CORES_DOS_MESES[i] }]} aria-hidden />
              <Text style={styles.chipTexto}>{nome}</Text>
              {podeTirar ? (
                <Pressionavel
                  accessibilityRole="button"
                  accessibilityLabel={t.tirar(nome)}
                  hitSlop={12}
                  onPress={() => setMeses((atuais) => atuais.filter((a) => !mesmoMes(a, m)))}>
                  <Text style={styles.tirar}>×</Text>
                </Pressionavel>
              ) : null}
            </View>
          );
        })}
        {meses.length < MAXIMO_DE_MESES ? (
          <Pressionavel
            accessibilityRole="button"
            accessibilityLabel={t.adicionarLido}
            onPress={() => setFolhaAberta(true)}
            style={[styles.chip, styles.chipAdicionar]}>
            <Text style={[styles.chipTexto, styles.adicionarTexto]}>{t.adicionar}</Text>
          </Pressionavel>
        ) : null}
      </View>

      <ComparacaoMensal meses={meses} inicios={inicios} />

      <Botao titulo={t.voltar} variante="link" onPress={voltar} />

      <FolhaDeMeses
        visivel={folhaAberta}
        escolhidos={meses}
        hoje={hoje}
        aoEscolher={adicionar}
        aoFechar={() => setFolhaAberta(false)}
      />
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
  chip: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espaco.sm,
    paddingHorizontal: espaco.md - 2,
    borderRadius: 999,
    backgroundColor: papeis.superficie,
    ...sombra.cartao,
  },
  amostra: { width: 10, height: 10, borderRadius: 3 },
  chipTexto: { ...tipos.rotulo },
  tirar: { fontSize: 18, lineHeight: 20, color: papeis.textoSuave },
  chipAdicionar: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: cores.plum,
    shadowOpacity: 0,
    elevation: 0,
  },
  adicionarTexto: { color: papeis.acentoTexto },
  veu: { flex: 1, backgroundColor: 'rgba(62,35,56,0.35)' },
  folha: {
    backgroundColor: papeis.superficie,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: espaco.lg,
    gap: espaco.sm,
  },
  anos: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm },
  celula: {
    width: '22.5%',
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: papeis.fundo,
  },
  celulaEscolhida: { backgroundColor: cores.ink },
  celulaFutura: { opacity: 0.35 },
  celulaTexto: { ...tipos.corpo },
  celulaTextoEscolhida: { color: cores.white, fontWeight: '600' },
});
