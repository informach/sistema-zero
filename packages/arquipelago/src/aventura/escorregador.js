// A montagem e o percurso usam a mesma curva. A pose muda apenas nas
// transições entre a escada, o patamar e a descida.
const { PI, cos, sin } = Math
export const rampa = (t) => [93, 2.16 + 1.96 * cos(PI * t), 23 + 9 * t]
const suave = (t) => t * t * (3 - 2 * t)
export function poseEscorregador(f) {
  return f < 0.42 ? 'subir_escada' : f < 0.58 ? 'andar_frente' : 'escorregar'
}
export function percorrerEscorregador(f) {
  if (f < 0.42) {
    const passo = (f / 0.42) * 12
    const altura = ((Math.floor(passo) + suave(passo % 1)) * 4.125) / 12
    return [93, Math.max(0.025, altura), 19.4 + (1.26 * f) / 0.42, 0]
  }
  if (f < 0.58) return [93, 4.125, 20.66 + (f - 0.42) * 14.625, 0]
  const tempo = (f - 0.58) / 0.42
  const t = 0.18 * tempo + 0.82 * suave(tempo)
  const [x, y, z] = rampa(t)
  const inclinacao = Math.atan2(1.96 * PI * sin(PI * t), 9)
  const transicao = suave(Math.min(1, t * 8))
  return [
    x,
    Math.max(0.08, y + 0.005 + 0.065 * transicao - 0.33 * transicao),
    z,
    0,
    inclinacao * 0.68,
  ]
}
