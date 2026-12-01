import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, Pattern, Rect } from 'react-native-svg';
import type { DataLocal, Nivel } from '@mindcycle/shared';

import { cores, espaco, papeis, tipos } from '@/ui/tema';

// Gráficos da retrospectiva (HU23) e da comparação (HU31). Todo valor vem escrito
// ao lado do desenho: a barra só ajuda a ver a proporção (RNF11).

/** Uma barra vertical por mês, com o valor e o mês embaixo; o mês em foco fica em rosa. */
export function BarrasPorMes({
  itens,
  rotuloLido,
}: {
  itens: { chave: string; rotulo: string; valor: number | null; atual?: boolean }[];
  /** O gráfico inteiro é lido como uma frase, em vez de barra por barra. */
  rotuloLido: string;
}) {
  const maior = Math.max(1, ...itens.map((i) => i.valor ?? 0));
  const menor = Math.min(...itens.map((i) => i.valor ?? maior));
  // Valores parecidos (como intervalos de 27 a 31 dias) ficariam com barras
  // iguais a partir do zero; a base sobe para a diferença aparecer.
  const base = menor > maior * 0.6 ? menor * 0.8 : 0;
  return (
    <View style={styles.barras} accessible accessibilityLabel={rotuloLido}>
      {itens.map((item) => {
        const proporcao = item.valor === null ? 0 : (item.valor - base) / (maior - base || 1);
        return (
          <View key={item.chave} style={styles.colunaBarra}>
            <View style={styles.trilhoVertical}>
              <View
                style={[
                  styles.barraVertical,
                  { height: `${Math.max(proporcao * 100, item.valor ? 8 : 0)}%` },
                  item.atual && styles.barraAtual,
                ]}
              />
            </View>
            <Text style={[styles.valorBarra, item.atual && styles.textoAtual]}>
              {item.valor ?? '–'}
            </Text>
            <Text style={[tipos.legenda, item.atual && styles.textoAtual]}>{item.rotulo}</Text>
          </View>
        );
      })}
    </View>
  );
}

/**
 * Uma linha da comparação: o nome do mês, a barra e o valor. Sem registro, a
 * barra fica listrada e o valor diz "sem registro" (HU31, CA2).
 */
export function BarraDoMes({
  nome,
  valor,
  maior,
  cor,
  semRegistro,
  rotuloLido,
}: {
  nome: string;
  valor: number;
  maior: number;
  cor: string;
  semRegistro?: boolean;
  rotuloLido: string;
}) {
  return (
    <View style={styles.linhaMes} accessible accessibilityLabel={rotuloLido}>
      <Text style={[tipos.rotulo, styles.nomeMes]} numberOfLines={1}>
        {nome}
      </Text>
      <View style={styles.trilho}>
        {semRegistro ? (
          <Listrado />
        ) : (
          <View
            style={[
              styles.barra,
              { width: `${(valor / Math.max(maior, 1)) * 100}%`, backgroundColor: cor },
            ]}
          />
        )}
      </View>
      <Text style={[styles.valorLinha, semRegistro && styles.valorSemRegistro]}>
        {semRegistro ? 'sem\nregistro' : valor}
      </Text>
    </View>
  );
}

function Listrado() {
  return (
    <Svg width="100%" height="100%">
      <Defs>
        <Pattern id="listras" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <Line x1="0" y1="0" x2="0" y2="8" stroke={cores.blush} strokeWidth="6" />
        </Pattern>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#listras)" />
    </Svg>
  );
}

export const corDisposicao: Record<Nivel, string> = {
  3: '#C9B3E6',
  2: '#E3D6F2',
  1: cores.white,
};

/**
 * O mês em quadradinhos, um por dia, pintados pela disposição registrada. O dia
 * que começou a menstruação fica em rosa. Lido como uma frase só.
 */
export function FaixaDoMes({
  ano,
  mes,
  disposicoes,
  inicios,
  rotuloLido,
}: {
  ano: number;
  mes: number;
  disposicoes: Map<DataLocal, Nivel>;
  inicios: DataLocal[];
  rotuloLido: string;
}) {
  const totalDias = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const prefixo = `${ano}-${String(mes).padStart(2, '0')}`;
  return (
    <View style={styles.faixa} accessible accessibilityLabel={rotuloLido}>
      {Array.from({ length: totalDias }, (_, i) => {
        const data = `${prefixo}-${String(i + 1).padStart(2, '0')}`;
        const nivel = disposicoes.get(data);
        const inicio = inicios.includes(data);
        return (
          <View
            key={data}
            style={[
              styles.dia,
              nivel !== undefined && { backgroundColor: corDisposicao[nivel] },
              nivel === 1 && styles.diaBaixa,
              inicio && styles.diaInicio,
            ]}>
            <Text style={styles.numeroDia}>{i + 1}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  barras: { flexDirection: 'row', gap: espaco.sm, alignItems: 'flex-end' },
  colunaBarra: { flex: 1, alignItems: 'center', gap: 2 },
  trilhoVertical: { height: 64, width: '100%', justifyContent: 'flex-end' },
  barraVertical: { width: '100%', borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 4, borderBottomRightRadius: 4, backgroundColor: '#EADCE6' },
  barraAtual: { backgroundColor: cores.rose },
  valorBarra: { ...tipos.legenda, color: papeis.texto, marginTop: 4 },
  textoAtual: { color: papeis.texto, fontWeight: '700' },
  linhaMes: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  nomeMes: { width: 84 },
  trilho: { flex: 1, height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: '#F6EEF3' },
  barra: { height: '100%', borderRadius: 7 },
  valorLinha: { width: 56, textAlign: 'right', fontFamily: 'Fraunces-SemiBold', fontSize: 18, color: papeis.texto },
  valorSemRegistro: { ...tipos.legenda, fontFamily: undefined, lineHeight: 14 },
  faixa: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dia: {
    width: '8.6%',
    aspectRatio: 1,
    borderRadius: 6,
    backgroundColor: '#F3EAF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  diaBaixa: { borderWidth: 2, borderColor: '#D8C5E8' },
  diaInicio: { backgroundColor: cores.rose },
  numeroDia: { fontSize: 11, color: papeis.texto },
});
