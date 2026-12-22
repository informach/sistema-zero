import { svgDataUrl } from '../cena-art'
import type { PensaBoardNode } from './board'

type Strokes = PensaBoardNode['strokes']
type Point = Strokes[number][number]

export const FAISCA_SKETCH_SPRITE_SIZE = 256
export const FAISCA_SKETCH_INK = { color: '#0f1a33', width: 10 } as const

/** Identifica a cópia editável criada pelo Caprichar para este quadro. */
export function faiscaPintaSketchId(boardId: string, version?: string): string {
  const base = `pensa-${boardId.toLowerCase()}`
  return version ? `${base}-${version}` : base
}

export function isFaiscaPintaSketchId(boardId: string, assetId: string): boolean {
  const base = faiscaPintaSketchId(boardId)
  return (
    assetId === base ||
    (assetId.startsWith(`${base}-`) && /^[0-9a-f]{10}$/.test(assetId.slice(base.length + 1)))
  )
}

export function strokePath(stroke: readonly Point[]): string {
  const first = stroke[0]
  if (stroke.length === 1 && first) return `M${first.x} ${first.y}l.1 .1`
  return stroke.map((point, index) => `${index ? 'L' : 'M'}${point.x} ${point.y}`).join('')
}

/** Enquadra os traços na folha quadrada, mantendo a proporção do personagem. */
export function faiscaSketchPaths(strokes: Strokes, size: number, maxPoints = Infinity): string[] {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const stroke of strokes) {
    for (const { x, y } of stroke) {
      minX = Math.min(minX, x)
      minY = Math.min(minY, y)
      maxX = Math.max(maxX, x)
      maxY = Math.max(maxY, y)
    }
  }
  const scale = (size * 0.875) / Math.max(maxX - minX, maxY - minY, 1)
  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  return strokes.map((stroke) => {
    const stride = Math.max(1, Math.ceil(stroke.length / maxPoints))
    const points = stroke.flatMap(({ x, y }, index) =>
      index % stride === 0 || index === stroke.length - 1
        ? [
            {
              x: Math.round(size / 2 + (x - centerX) * scale),
              y: Math.round(size / 2 + (y - centerY) * scale),
            },
          ]
        : [],
    )
    return strokePath(points)
  })
}

/** Só coordenadas numéricas entram no SVG. A folha branca é da interface, não da arte. */
export function faiscaSketchSprite(strokes: Strokes): string {
  const size = FAISCA_SKETCH_SPRITE_SIZE
  // Um traço denso ainda precisa caber como material do Estúdio. Mantém as pontas.
  const path = faiscaSketchPaths(strokes, size, 500).join('')
  const { color, width } = FAISCA_SKETCH_INK
  return `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/></svg>`)}`
}

/** No Quem? que só tem um balão, a figura neutra representa o personagem contado. */
export const FAISCA_DESCRIBED_ACTOR_ART = svgDataUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="23" r="15" fill="#c8e1ff" stroke="#274778" stroke-width="4"/><path d="M13 70a27 27 0 0 1 54 0Z" fill="#c8e1ff" stroke="#274778" stroke-width="4" stroke-linejoin="round"/></svg>',
)
