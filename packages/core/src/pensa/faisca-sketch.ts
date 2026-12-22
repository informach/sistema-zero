import { svgDataUrl } from '../cena-art'
import type { PensaBoardNode } from './board'

type Strokes = PensaBoardNode['strokes']
type Point = Strokes[number][number]

export const FAISCA_SKETCH_SPRITE_SIZE = 256

export function strokePath(stroke: readonly Point[]): string {
  const first = stroke[0]
  if (stroke.length === 1 && first) return `M${first.x} ${first.y}l.1 .1`
  return stroke.map((point, index) => `${index ? 'L' : 'M'}${point.x} ${point.y}`).join('')
}

/** Só coordenadas numéricas entram no SVG. A folha branca é da interface, não da arte. */
export function faiscaSketchSprite(strokes: Strokes): string {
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
  const size = FAISCA_SKETCH_SPRITE_SIZE
  const scale = (size - 32) / Math.max(maxX - minX, maxY - minY, 1)
  const centerX = (minX + maxX) / 2
  const centerY = (minY + maxY) / 2
  const paths = strokes.map((stroke) => {
    // Um desenho muito denso ainda precisa caber como material do Estúdio. Mantém as pontas.
    const stride = Math.max(1, Math.ceil(stroke.length / 500))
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
  return `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><path d="${paths.join('')}" fill="none" stroke="#0f1a33" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`)}`
}

/** No Quem? que só tem um balão, a figura neutra representa o personagem contado. */
export const FAISCA_DESCRIBED_ACTOR_ART = svgDataUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><circle cx="40" cy="23" r="15" fill="#c8e1ff" stroke="#274778" stroke-width="4"/><path d="M13 70a27 27 0 0 1 54 0Z" fill="#c8e1ff" stroke="#274778" stroke-width="4" stroke-linejoin="round"/></svg>',
)
