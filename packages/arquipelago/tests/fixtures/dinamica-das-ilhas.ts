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

// Forças externas contínuas no laboratório, sem os impulsos de contato.
export function medirForcas(
  corpo: import('@dimforge/rapier3d-compat').RigidBody,
  gravidade: import('@dimforge/rapier3d-compat').Vector,
) {
  const massaKg = corpo.mass(),
    f = corpo.userForce(),
    fator = massaKg * corpo.gravityScale()
  return {
    massaKg,
    resultanteN: {
      x: f.x + gravidade.x * fator,
      y: f.y + gravidade.y * fator,
      z: f.z + gravidade.z * fator,
    },
  }
}
