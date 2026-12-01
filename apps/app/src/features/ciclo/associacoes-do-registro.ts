import {
  FASES,
  sintomasComunsDaFase,
  type Checkin,
  type Fase,
  type Sintoma,
} from '@mindcycle/shared';

// A HU01 é uma lista educativa curta, não exaustiva. Estes complementos cobrem
// os demais itens da HU04; fontes e limites em docs/qualidade/hu08-estimativa-sintomas.md.
const complementos: Partial<Record<Sintoma, readonly Fase[]>> = {
  dor_nas_pernas: ['menstrual'],
  nausea: ['menstrual', 'lutea'],
  acne: ['menstrual', 'lutea'],
  desanimo: ['menstrual', 'lutea'],
  ansiedade: ['menstrual', 'lutea'],
  alteracao_do_sono: ['menstrual', 'lutea'],
  dificuldade_de_concentracao: ['menstrual', 'lutea'],
};

export interface AssociacaoDoRegistro {
  fase: Fase;
  sintomas: Sintoma[];
}

/** Lista associações educativas, sem pontuação, inferência de fase ou acesso às datas. */
export function associacoesDoRegistro(
  registro: Pick<Checkin, 'semSintomas' | 'sintomas'>,
): AssociacaoDoRegistro[] {
  if (registro.semSintomas) return [];
  const selecionados = new Set(registro.sintomas.map((item) => item.sintoma));
  return FASES.flatMap((fase) => {
    const comuns = sintomasComunsDaFase(fase);
    const sintomas = [...selecionados]
      .filter((sintoma) => comuns.includes(sintoma) || complementos[sintoma]?.includes(fase))
      .sort();
    return sintomas.length ? [{ fase, sintomas }] : [];
  });
}
