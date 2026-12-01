import type { Fase, Intensidade } from '@mindcycle/shared';

// Tokens de assets/brand/colors. Combinações de texto e fundo usadas aqui
// passam no WCAG 2.1 AA (RNF11): ink sobre rose 4,87; plum sobre ground 4,90;
// inkSoft sobre ground 5,18. Branco sobre rose (2,87) não passa: não use.
export const cores = {
  rose: '#EC6F9C',
  roseDeep: '#D6558A',
  lilac: '#A98BD1',
  coral: '#FF9E86',
  plum: '#8A5C77',
  ground: '#FBF1F5',
  blush: '#F6E7EF',
  white: '#FFFFFF',
  ink: '#3E2338',
  inkSoft: '#7A5E71',
} as const;

// HU04: intensidade por cor, sempre acompanhada do rótulo leve/moderada/intensa.
export const coresIntensidade = {
  1: { fundo: '#FCE4EC', texto: cores.ink },
  2: { fundo: '#F3A7C2', texto: cores.ink },
  3: { fundo: '#C2185B', texto: cores.white },
} as const satisfies Record<Intensidade, { fundo: string; texto: string }>;

// Cor de fundo de cada fase do ciclo (HU28; o calendário da HU10 usa as mesmas).
// O texto vai sempre em ink e passa no AA: rose 4,87; coral 6,98; dourado 8,52;
// lilac 4,86. A cor nunca é a única pista: o nome da fase aparece junto.
// O dourado não é da marca: entrou porque são quatro fases e a marca tem três matizes.
export const coresFase = {
  menstrual: cores.rose,
  folicular: cores.coral,
  ovulatoria: '#F2C36B',
  lutea: cores.lilac,
} as const satisfies Record<Fase, string>;

// Fundo claro de cada fase, para os dias do calendário e as etiquetas: ink sobre
// eles passa folgado no AA, e inkSoft passa de 4,53 a 5,02. A cor cheia (coresFase)
// marca o dia de hoje e os pontos: sobre ela só ink passa, inkSoft não (até 3,49).
export const coresFaseSuave = {
  menstrual: '#FBDDE8',
  folicular: '#FFE6DD',
  ovulatoria: '#FCEFD3',
  lutea: '#ECE4F6',
} as const satisfies Record<Fase, string>;

/** Fraunces (assets/brand) para títulos; carregada em app/_layout.tsx. */
export const fonteTitulo = 'Fraunces-SemiBold';

// Cores por papel: os componentes usam estas, não as da marca direto. Pares medidos
// em tema.spec.ts (AA, RNF11): textoSuave sobre superficieSuave 4,80; perigo sobre
// branco 6,74 e sobre o fundo 6,10.
export const papeis = {
  fundo: cores.ground,
  superficie: cores.white,
  superficieSuave: cores.blush,
  texto: cores.ink,
  textoSuave: cores.inkSoft,
  acento: cores.rose,
  acentoTexto: cores.plum,
  // Só para a ação que apaga dados (excluir conta): um vinho, distinto do plum.
  perigo: '#A3324B',
} as const;

// Escala de tipos. A Fraunces fica nos títulos de tela e de seção, como na aba
// Ciclo; o resto usa a fonte do sistema. O arquivo da Fraunces só tem o peso SemiBold.
export const tipos = {
  titulo: { fontFamily: fonteTitulo, fontSize: 30, lineHeight: 36, color: cores.ink },
  secao: { fontFamily: fonteTitulo, fontSize: 22, lineHeight: 28, color: cores.ink },
  cartao: { fontSize: 18, lineHeight: 24, fontWeight: '600', color: cores.ink },
  corpo: { fontSize: 16, lineHeight: 24, color: cores.ink },
  apoio: { fontSize: 15, lineHeight: 22, color: cores.inkSoft },
  rotulo: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: cores.ink },
  legenda: { fontSize: 13, lineHeight: 18, color: cores.inkSoft },
} as const;

// Profundidade suave para cartões, no lugar da borda clara.
export const sombra = {
  cartao: {
    shadowColor: cores.ink,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;

export const espaco = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const raio = {
  campo: 12,
  botao: 999,
  cartao: 20,
} as const;

/** Largura máxima do conteúdo: em telas largas, como tablets, o formulário não estica. */
export const larguraMaxima = 480;
