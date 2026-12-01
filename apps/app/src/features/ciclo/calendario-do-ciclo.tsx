import {
  fasesDoCalendario,
  gradeDoMes,
  podeEstimar,
  type DataLocal,
  type Fase,
  type InicioMenstruacao,
  type PerfilCiclo,
} from '@mindcycle/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { textos } from '@/textos';
import { Texto } from '@/ui/componentes';
import { useMovimentoReduzido } from '@/ui/movimento';
import { entradaNaDirecao } from '@/ui/transicoes';
import { cores, coresFase, coresFaseSuave, espaco, fonteTitulo, raio } from '@/ui/tema';

import { FasesDoCiclo } from './fases-do-ciclo';

/**
 * HU10: o mês com cada dia no fundo claro da sua fase estimada (modelo da HU05).
 * Dias depois do fim da duração informada ficam sem cor: não há previsão do
 * próximo ciclo. Hoje tem a cor cheia e os inícios registrados têm um ponto. As
 * etiquetas das fases (HU28) servem de legenda e abrem a explicação de cada uma.
 */
export function CalendarioDoCiclo({
  inicios,
  perfil,
  hoje,
  faseAtual,
}: {
  inicios: InicioMenstruacao[];
  perfil: PerfilCiclo | null;
  hoje: DataLocal;
  faseAtual?: Fase;
}) {
  const t = textos.ciclo.calendario;
  const [ano, mesHoje] = hoje.split('-').map(Number);
  const [mes, setMes] = useState({ ano, mes: mesHoje });
  // Direção do último toque nas setas: o mês novo entra desse lado. Zero ao abrir,
  // para a grade não animar na primeira vez.
  const [direcao, setDirecao] = useState<1 | -1 | 0>(0);
  const reduzido = useMovimentoReduzido();
  const datasDeInicio = new Set(inicios.map((i) => i.data));
  const comCores = podeEstimar(perfil);
  // Os inícios são ordenados uma vez; cada célula só consulta.
  const faseDe = fasesDoCalendario({ inicios, perfil });

  const mudarMes = (passo: 1 | -1) => {
    setDirecao(passo);
    setMes(({ ano: a, mes: m }) => {
      const indice = a * 12 + (m - 1) + passo;
      return { ano: Math.floor(indice / 12), mes: (indice % 12) + 1 };
    });
  };

  return (
    <View style={styles.cartao}>
      <View style={styles.cabecalho}>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.mes}>
          {t.mes(mes.ano, mes.mes)}
        </Text>
        <View style={styles.setas}>
          <BotaoMes simbolo="‹" rotulo={t.mesAnterior} onPress={() => mudarMes(-1)} />
          <BotaoMes simbolo="›" rotulo={t.proximoMes} onPress={() => mudarMes(1)} />
        </View>
      </View>

      <View style={styles.semana} importantForAccessibility="no-hide-descendants">
        {t.diasDaSemana.map((letra, i) => (
          <Text key={i} style={styles.diaDaSemana}>
            {letra}
          </Text>
        ))}
      </View>

      <Animated.View
        key={`${mes.ano}-${mes.mes}`}
        entering={direcao === 0 ? undefined : entradaNaDirecao(reduzido, direcao)}>
      {gradeDoMes(mes.ano, mes.mes).map((semana, s) => (
        <View key={s} style={styles.semana}>
          {semana.map((data, d) => {
            if (!data) {
              return <View key={d} style={styles.celula} />;
            }
            const fase = faseDe(data);
            const inicio = datasDeInicio.has(data);
            const ehHoje = data === hoje;
            const fundo = fase
              ? ehHoje
                ? coresFase[fase]
                : coresFaseSuave[fase]
              : 'transparent';
            // key pela data: a célula é recriada ao trocar de mês. No Android, o
            // arredondamento some quando o fundo muda numa View reaproveitada.
            return (
              <View
                key={data}
                accessible
                accessibilityLabel={t.rotuloDia({ data, fase, inicio, hoje: ehHoje })}
                style={styles.celula}>
                <View
                  style={[
                    styles.dia,
                    { backgroundColor: fundo },
                    ehHoje && !fase && styles.hojeSemFase,
                  ]}>
                  {inicio && <View style={[styles.pontoInicio, styles.pontoNoCanto]} />}
                  <Text
                    maxFontSizeMultiplier={1.4}
                    style={[styles.numero, ehHoje && styles.numeroHoje]}>
                    {Number(data.slice(8))}
                  </Text>
                  {fase && (
                    <Text
                      maxFontSizeMultiplier={1.4}
                      style={[styles.inicial, ehHoje && styles.inicialHoje]}>
                      {t.inicial[fase]}
                    </Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      ))}
      </Animated.View>

      <View style={styles.legendaInicio} importantForAccessibility="no-hide-descendants">
        <View style={styles.pontoInicio} />
        <Texto suave style={styles.textoPequeno}>
          {t.legendaInicio}
        </Texto>
      </View>
      {!comCores && (
        <Texto suave style={styles.textoPequeno}>
          {t.semCores}
        </Texto>
      )}
      <FasesDoCiclo faseAtual={faseAtual} />
    </View>
  );
}

function BotaoMes({
  simbolo,
  rotulo,
  onPress,
}: {
  simbolo: string;
  rotulo: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.botaoMes, pressed && { opacity: 0.7 }]}>
      <Text style={styles.simboloMes}>{simbolo}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cartao: {
    gap: espaco.sm,
    padding: espaco.md,
    borderRadius: raio.cartao,
    backgroundColor: cores.white,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espaco.sm,
  },
  // Com fonte ampliada, o mês quebra em duas linhas em vez de empurrar as setas.
  mes: { flexShrink: 1, fontFamily: fonteTitulo, fontSize: 20, lineHeight: 26, color: cores.ink },
  setas: { flexDirection: 'row', flexShrink: 0, gap: espaco.xs },
  botaoMes: {
    width: 44,
    height: 44,
    borderRadius: raio.botao,
    backgroundColor: cores.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simboloMes: { fontSize: 22, lineHeight: 24, fontWeight: '700', color: cores.ink },
  semana: { flexDirection: 'row' },
  diaDaSemana: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: cores.inkSoft,
    paddingVertical: espaco.xs,
  },
  celula: { flex: 1, aspectRatio: 1, padding: 3 },
  dia: {
    flex: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hojeSemFase: { borderWidth: 2, borderColor: cores.ink },
  numero: { fontSize: 14, fontWeight: '500', color: cores.ink },
  numeroHoje: { fontWeight: '800' },
  pontoInicio: { width: 6, height: 6, borderRadius: 3, backgroundColor: cores.ink },
  pontoNoCanto: { position: 'absolute', top: 5, right: 5 },
  inicial: { fontSize: 10, lineHeight: 12, fontWeight: '700', color: cores.inkSoft },
  // Hoje o fundo é a cor cheia da fase, e inkSoft sobre ela fica abaixo de 4,5:1
  // (de 1,99 a 3,49). Em ink, a inicial passa no AA como o número do dia (RNF11).
  inicialHoje: { color: cores.ink },
  legendaInicio: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  textoPequeno: { fontSize: 13, lineHeight: 18 },
});
