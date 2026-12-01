import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Pattern, Rect, Stop } from 'react-native-svg';

import { cores } from '../tema';

/** Pontas do degradê. `inkSoft` e `plum` passam no AA (≥ 4,5) sobre as duas (RNF11). */
export const CORES_PAPEL = ['#FBF1F5', '#F6E7EF'] as const;

// Grão: um mosaico de 48 dp com pontinhos pequenos, bem leve (≤ 0.04 de opacidade).
const GRAO = [
  [6, 9], [19, 31], [31, 14], [42, 40], [12, 44], [27, 3], [37, 26], [3, 24],
] as const;

/** Fundo estático das telas de leitura longa, como os termos. Preenche a tela. */
export function FundoPapel() {
  return (
    <View
      testID="fundo-papel"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="papelDegrade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={CORES_PAPEL[0]} />
            <Stop offset="1" stopColor={CORES_PAPEL[1]} />
          </LinearGradient>
          <Pattern id="papelGrao" width={48} height={48} patternUnits="userSpaceOnUse">
            {GRAO.map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={0.8} fill={cores.plum} opacity={0.04} />
            ))}
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#papelDegrade)" />
        <Rect width="100%" height="100%" fill="url(#papelGrao)" />
      </Svg>
    </View>
  );
}
