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
export function pista(
  x: number,
  z: number,
  rumo: number,
  topo: number,
  altura: number,
  comprimento: number,
) {
  const dx = sin(rumo),
    dz = cos(rumo)
  return (t: number): [number, number, number, number, number] => [
    x + comprimento * t * dx,
    topo - altura / 2 + (altura / 2) * cos(PI * t),
    z + comprimento * t * dz,
    rumo,
    Math.atan2((altura / 2) * PI * sin(PI * t), comprimento),
  ]
}
const parque = pista(93, 23, 0, 4.12, 3.92, 9)
export function rampa(t: number): [number, number, number] {
  const [x, y, z] = parque(t)
  return [x, y, z]
}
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
  return descer(parque, (f - 0.58) / FIM_ESCADA)
}
export function descer(
  curva: ReturnType<typeof pista>,
  tempo: number,
): [number, number, number, number, number] {
  const t = 0.18 * tempo + 0.82 * suave(tempo)
  const [x, y, z, rumo, inclinacao] = curva(t)
  const transicao = suave(Math.min(1, t * 8))
  return [x, y + 0.005 + 0.065 * transicao, z, rumo, inclinacao * 0.68]
}
