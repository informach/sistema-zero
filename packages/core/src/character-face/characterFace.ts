/** Same order as the five expression banks in the Cena Viva spritesheet. */
export const expressions = ['normal', 'feliz', 'triste', 'bravo', 'surpreso'] as const
export type Expression = (typeof expressions)[number]
export const styles = ['redonda', 'cartum', 'bichinho', 'robô', 'ciclope', 'perfil'] as const
export const eyes = ['pontos', 'brilho', 'visor'] as const
export const mouths = ['sorriso', 'gatinho', 'reta'] as const
export const brows = ['suaves', 'fortes', 'sem'] as const
export type Stroke = { color: string; points: [number, number][] }
export type FacePosition = { x: number; y: number; size: number; angle: number }
export type CharacterFace = FacePosition & {
  style: (typeof styles)[number]
  eye: (typeof eyes)[number]
  mouth: (typeof mouths)[number]
  brow: (typeof brows)[number]
  ink: string
  drawings: Partial<Record<Expression, Stroke[]>>
}
export const home: FacePosition = { x: 0.5, y: 0.4, size: 0.55, angle: 0 }
export const strokeLimit = 40
export const pointLimit = 150
export function preset(
  style: CharacterFace['style'],
): Pick<CharacterFace, 'style' | 'eye' | 'mouth' | 'brow'> {
  return {
    style,
    eye: style === 'robô' ? 'visor' : style === 'redonda' ? 'pontos' : 'brilho',
    mouth: style === 'bichinho' ? 'gatinho' : style === 'robô' ? 'reta' : 'sorriso',
    brow: style === 'cartum' ? 'fortes' : 'suaves',
  }
}
export function newFace(): CharacterFace {
  return { ...home, ...preset('redonda'), ink: '#30213f', drawings: {} }
}
function record(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}
function color(v: unknown) {
  return typeof v === 'string' && /^#[a-fA-F0-9]{6}$/.test(v) ? v : '#30213f'
}
function bounded(v: unknown, def: number, min = 0, max = 1) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def
}
function option<T extends string>(v: unknown, list: readonly T[], def: T): T {
  return list.find((x) => v === x) ?? def
}
export function faceField(raw: Record<string, unknown>): { carinha?: CharacterFace } {
  const v = raw.carinha
  if (!record(v) || !styles.some((s) => s === v.style)) return {}
  const defaults = preset(option(v.style, styles, 'redonda'))
  const drawings: CharacterFace['drawings'] = {}
  if (record(v.drawings))
    for (const e of expressions) {
      const lines = v.drawings[e]
      if (!Array.isArray(lines)) continue
      const strokes: Stroke[] = []
      for (const line of lines.slice(0, strokeLimit)) {
        if (!record(line) || !Array.isArray(line.points)) continue
        const points: Stroke['points'] = []
        for (const pt of line.points.slice(0, pointLimit)) {
          if (Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite))
            points.push([bounded(pt[0], 0, 0, 100), bounded(pt[1], 0, 0, 100)])
        }
        if (points.length) strokes.push({ color: color(line.color), points })
      }
      if (strokes.length) drawings[e] = strokes
    }
  return {
    carinha: {
      style: defaults.style,
      eye: option(v.eye, eyes, defaults.eye),
      mouth: option(v.mouth, mouths, defaults.mouth),
      brow: option(v.brow, brows, defaults.brow),
      ink: color(v.ink),
      drawings,
      x: bounded(v.x, home.x),
      y: bounded(v.y, home.y),
      size: bounded(v.size, home.size, 0.08, 1.5),
      angle: bounded(v.angle, 0, -180, 180),
    },
  }
}
