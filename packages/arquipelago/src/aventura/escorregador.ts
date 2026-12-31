export const escadaFrontal = {
  x: 93,
  inicio: 19.36,
  fim: 20.68,
  altura: 4.125,
  degraus: 12,
} as const
export const FIM_ESCADA = 0.42
export const passosEscada = (f: number) =>
  escadaFrontal.degraus * Math.max(0, Math.min(1, f / FIM_ESCADA))
// A montagem e o percurso usam a mesma curva. A pose muda apenas nas
// transições entre a escada, o patamar e a descida.
const { PI, cos, sin } = Math
export const rampa = (t: number): [number, number, number] => [
  93,
  2.16 + 1.96 * cos(PI * t),
  23 + 9 * t,
]
const suave = (t: number) => t * t * (3 - 2 * t)
export function poseEscorregador(f: number) {
  return f < FIM_ESCADA ? 'subir_escada' : f < 0.58 ? 'andar_frente' : 'escorregar'
}
export function percorrerEscorregador(f: number): [number, number, number, number, number?] {
  if (f < FIM_ESCADA) {
    const passo = passosEscada(f)
    const altura =
      ((Math.floor(passo) + suave(passo % 1)) * escadaFrontal.altura) / escadaFrontal.degraus
    return [93, Math.max(0.025, altura), 19.4 + (1.26 * f) / FIM_ESCADA, 0]
  }
  if (f < 0.58) return [93, 4.125, 20.93 + (f - FIM_ESCADA) * (2.07 / 0.16), 0]
  const tempo = (f - 0.58) / FIM_ESCADA
  const t = 0.18 * tempo + 0.82 * suave(tempo)
  const [x, y, z] = rampa(t)
  const inclinacao = Math.atan2(1.96 * PI * sin(PI * t), 9)
  const transicao = suave(Math.min(1, t * 8))
  return [x, y + 0.005 + 0.065 * transicao, z, 0, inclinacao * 0.68]
}
