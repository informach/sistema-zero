// Janelas em segundos. Uma troca de qualidade não deve oscilar com o FPS.
export function controleResolucao() {
  let lento = 0,
    rapido = 0
  return (dt: number, atual: number, teto: number) => {
    if (dt <= 0) return atual
    lento = dt > 0.049 ? lento + dt : Math.max(0, lento - dt * 2)
    rapido = dt < 0.023 ? rapido + dt : 0
    if (lento < 2 && rapido < 4) return atual
    const escala = Math.min(teto, Math.max(0.85, atual + (lento >= 2 ? -0.15 : 0.1)))
    lento = rapido = 0
    return escala
  }
}
