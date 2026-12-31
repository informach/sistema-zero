// Somente a bancada usa corpos rígidos. Unidades SI e passo de 1/60 s.
export const dinamica = {
  revisao: 1,
  caixa: {
    massaKg: 1,
    atrito: 0.5,
    restituicao: 0,
    amortecimentoLinear: 0,
    amortecimentoAngular: 0,
    podeDormir: true,
  },
  agua: { densidade: 1000, gravidade: 9.81, arrasto: 4, limiteMS2: 32 },
}
export function precisaCCD(velocidade: number, espessura: number, dt: number) {
  return Math.abs(velocidade) * dt >= espessura / 2
}
