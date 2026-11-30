import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { dataLocal } from '@mindcycle/shared';

import { ComparacaoMensal } from '@/features/retrospectiva/comparacao-mensal';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Botao, Tela, Texto, Titulo } from '@/ui/componentes';
import { espaco } from '@/ui/tema';

const t = textos.comparacaoMensal;

function mesAtual(fuso: string) {
  const hoje = dataLocal(new Date(), fuso);
  const [ano, mes] = hoje.split('-').map(Number);
  return { ano: ano!, mes: mes! };
}

function mesAnteriorA({ ano, mes }: { ano: number; mes: number }) {
  return mes === 1 ? { ano: ano - 1, mes: 12 } : { ano, mes: mes - 1 };
}

// ── Seletor de mês com limite máximo ─────────────────────────────────────────

interface SeletorProps {
  label: string;
  ano: number;
  mes: number;
  setAno: (fn: (a: number) => number) => void;
  setMes: (fn: (m: number) => number) => void;
  maxAno: number;
  maxMes: number;
}

function SeletorMes({ label, ano, mes, setAno, setMes, maxAno, maxMes }: SeletorProps) {
  const ehMax = ano === maxAno && mes === maxMes;

  function anterior() {
    setMes((m) => { if (m === 1) { setAno((a) => a - 1); return 12; } return m - 1; });
  }

  function proximo() {
    if (ehMax) return;
    setMes((m) => { if (m === 12) { setAno((a) => a + 1); return 1; } return m + 1; });
  }

  return (
    <View style={styles.seletor}>
      <Texto style={styles.labelSeletor}>{label}</Texto>
      <View style={styles.navSeletor}>
        <Botao titulo={t.mesAnterior} variante="link" onPress={anterior} />
        <Texto style={styles.mesSeletor}>{t.mes(ano, mes)}</Texto>
        <Botao titulo={t.proximoMes} variante="link" desabilitado={ehMax} onPress={proximo} />
      </View>
    </View>
  );
}

// ── Tela ──────────────────────────────────────────────────────────────────────

// HU31. Abre por cima das abas, a partir da aba Conta.
export default function ComparacaoMensalTela() {
  const { conta } = useSessao();
  const fuso = conta?.fuso ?? 'UTC';

  const atual = mesAtual(fuso);
  // Mês máximo selecionável = mês encerrado mais recente (mês anterior ao atual).
  const max = mesAnteriorA(atual);
  // A começa 2 meses atrás, B começa no mês anterior — distintos por padrão.
  const inicialA = mesAnteriorA(max);

  const [anoA, setAnoA] = useState(inicialA.ano);
  const [mesA, setMesA] = useState(inicialA.mes);
  const [anoB, setAnoB] = useState(max.ano);
  const [mesB, setMesB] = useState(max.mes);

  return (
    <Tela noTopo>
      <Titulo>{t.titulo}</Titulo>
      <Texto suave>{t.subtitulo}</Texto>

      <View style={styles.seletores}>
        <SeletorMes
          label={t.mesA}
          ano={anoA}
          mes={mesA}
          setAno={setAnoA}
          setMes={setMesA}
          maxAno={max.ano}
          maxMes={max.mes}
        />
        <SeletorMes
          label={t.mesB}
          ano={anoB}
          mes={mesB}
          setAno={setAnoB}
          setMes={setMesB}
          maxAno={max.ano}
          maxMes={max.mes}
        />
      </View>

      <ComparacaoMensal ano1={anoA} mes1={mesA} ano2={anoB} mes2={mesB} />

      <Botao titulo={t.voltar} variante="link" onPress={voltar} />
    </Tela>
  );
}

function voltar() {
  if (router.canGoBack()) router.back();
  else router.replace('/conta');
}

const styles = StyleSheet.create({
  seletores: {
    flexDirection: 'row',
    gap: espaco.sm,
  },
  seletor: {
    flex: 1,
    gap: espaco.xs,
  },
  labelSeletor: { fontWeight: '600', textAlign: 'center' },
  navSeletor: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mesSeletor: { flex: 1, textAlign: 'center', fontSize: 12 },
});
