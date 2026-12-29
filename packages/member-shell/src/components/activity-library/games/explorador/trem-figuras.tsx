import type { TremShape } from '@sistemazero/core/activity-games/explorador/m1'

/**
 * As figuras do trem (viewBox 60 × 60), as mesmas nos vagões, na bandeja e nas alternativas do
 * cartão: com outra cor na alternativa, a criança procuraria uma figura que o trem não tem.
 */
const FIGURAS: Record<TremShape, { d: string; cor: string }> = {
  estrela: {
    d: 'M30 5l7.4 15 16.6 2.3-12 11.6 2.9 16.4L30 42.5l-14.9 7.8 2.9-16.4-12-11.6 16.6-2.3z',
    cor: '#ffc02e',
  },
  bola: { d: 'M30 8a22 22 0 1 0 0.01 0z', cor: '#f368a6' },
  quadrado: { d: 'M10 10h40v40H10z', cor: '#0f9a55' },
  triangulo: { d: 'M30 6l25 45H5z', cor: '#ff8a3d' },
  coracao: {
    d: 'M30 52C12 40 4 30 4 20a12 12 0 0 1 26-6a12 12 0 0 1 26 6c0 10-8 20-26 32z',
    cor: '#e0413a',
  },
}

export function FiguraDoTrem({ shape }: Readonly<{ shape: TremShape }>) {
  const f = FIGURAS[shape]
  return <path d={f.d} fill={f.cor} stroke="#0f1a33" strokeWidth="3" strokeLinejoin="round" />
}
