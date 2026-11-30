// Contraste WCAG 2.1 para conferir, nos testes, que os fundos não derrubam o AA (RNF11).

function canais(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminancia(hex: string): number {
  const [r, g, b] = canais(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Razão de contraste WCAG 2.1 entre duas cores `#RRGGBB`. */
export function razaoDeContraste(texto: string, fundo: string): number {
  const a = luminancia(texto);
  const b = luminancia(fundo);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Cor resultante de `cor` com opacidade `alfa` sobre `fundo`, em `#RRGGBB`. */
export function misturar(fundo: string, cor: string, alfa: number): string {
  const f = canais(fundo);
  const c = canais(cor);
  const hex = f.map((v, i) => Math.round(v * (1 - alfa) + c[i]! * alfa).toString(16).padStart(2, '0'));
  return `#${hex.join('').toUpperCase()}`;
}
