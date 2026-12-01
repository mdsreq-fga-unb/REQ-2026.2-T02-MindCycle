import {
  diasEntre,
  SINTOMAS,
  type DataLocal,
  type RetrospectivaDTO,
  type Sintoma,
} from '@mindcycle/shared';

// HU23 e HU31: as contas que ligam um mês aos outros. Tudo aqui é puro: as telas
// só desenham. Nada é estimado: sem dado, a resposta é null (HU23, regra 3 e 5).

export interface MesAno {
  ano: number;
  mes: number;
}

export function mesmoMes(a: MesAno, b: MesAno): boolean {
  return a.ano === b.ano && a.mes === b.mes;
}

/** Soma `n` meses (negativo volta). */
export function somarMeses({ ano, mes }: MesAno, n: number): MesAno {
  const indice = ano * 12 + (mes - 1) + n;
  return { ano: Math.floor(indice / 12), mes: (indice % 12) + 1 };
}

/** Os `n` meses antes de `ref`, do mais antigo ao mais recente. */
export function mesesAntes(ref: MesAno, n: number): MesAno[] {
  return Array.from({ length: n }, (_, i) => somarMeses(ref, i - n));
}

/** Para ordenar: setembro de 2026 vem antes de outubro de 2026. */
export function chaveDoMes({ ano, mes }: MesAno): number {
  return ano * 12 + mes;
}

const prefixo = ({ ano, mes }: MesAno) => `${ano}-${String(mes).padStart(2, '0')}`;

export interface IntervaloCiclo {
  inicio: DataLocal;
  /** O início anterior usado como referência; null no primeiro da conta. */
  anterior: DataLocal | null;
  dias: number | null;
}

/** Cada início com os dias desde o anterior, do mais antigo ao mais recente. */
function intervalos(inicios: DataLocal[]): IntervaloCiclo[] {
  const ordenados = [...inicios].sort();
  return ordenados.map((inicio, i) => {
    const anterior = ordenados[i - 1] ?? null;
    return { inicio, anterior, dias: anterior ? diasEntre(anterior, inicio) : null };
  });
}

/** Os inícios do mês, cada um com o intervalo desde o anterior (que pode ser de outro mês). */
export function intervalosDoMes(inicios: DataLocal[], mes: MesAno): IntervaloCiclo[] {
  return intervalos(inicios).filter(({ inicio }) => inicio.startsWith(prefixo(mes)));
}

/** Os últimos `n` intervalos conhecidos até o fim do mês, do mais antigo ao mais recente. */
export function ultimosIntervalos(
  inicios: DataLocal[],
  ate: MesAno,
  n: number,
): (IntervaloCiclo & { dias: number })[] {
  const limite = prefixo(somarMeses(ate, 1));
  return intervalos(inicios)
    .filter((i): i is IntervaloCiclo & { dias: number } => i.dias !== null && i.inicio < limite)
    .slice(-n);
}

/** A média de todos os intervalos, arredondada; null sem nenhum intervalo. */
export function mediaDosIntervalos(inicios: DataLocal[]): number | null {
  const dias = intervalos(inicios).flatMap((i) => (i.dias === null ? [] : [i.dias]));
  if (dias.length === 0) {
    return null;
  }
  return Math.round(dias.reduce((soma, d) => soma + d, 0) / dias.length);
}

export interface Diferenca {
  tipo: 'mais' | 'menos' | 'igual';
  n: number;
}

/** Só a direção e o tamanho da diferença: o texto nunca diz se é bom ou ruim. */
export function diferenca(atual: number, anterior: number): Diferenca {
  const n = Math.abs(atual - anterior);
  return { tipo: atual > anterior ? 'mais' : atual < anterior ? 'menos' : 'igual', n };
}

export type Metrica = 'registros' | 'tarefas' | 'acolhimento';

/** O total do mês numa métrica; null quando a seção não tem registro (diferente de zero). */
export function totalDoMes(retro: RetrospectivaDTO, metrica: Metrica): number | null {
  switch (metrica) {
    case 'registros':
      return retro.checkins?.diasComRegistro ?? null;
    case 'tarefas':
      return retro.tarefas?.concluidas ?? null;
    case 'acolhimento':
      return retro.atividades?.total ?? null;
  }
}

/** Em quantos dias cada sintoma apareceu, do mais frequente ao menos. */
export function diasPorSintoma(retro: RetrospectivaDTO): { sintoma: Sintoma; dias: number }[] {
  const contagem = new Map<Sintoma, number>();
  for (const dia of retro.checkins?.registros ?? []) {
    for (const { sintoma } of dia.sintomas) {
      contagem.set(sintoma, (contagem.get(sintoma) ?? 0) + 1);
    }
  }
  return [...contagem.entries()]
    .map(([sintoma, dias]) => ({ sintoma, dias }))
    .sort((a, b) => b.dias - a.dias || SINTOMAS.indexOf(a.sintoma) - SINTOMAS.indexOf(b.sintoma));
}
