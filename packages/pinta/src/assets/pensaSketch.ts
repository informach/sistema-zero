import {
  FAISCA_SKETCH_INK,
  FAISCA_SKETCH_SPRITE_SIZE,
  faiscaSketchPaths,
} from '@sistemazero/core/pensa/faisca'
import { newId } from '../core/id'
import type { VectorSpriteAsset } from '../core/project'
import { createVectorSpriteAsset, PINTA_LIMITS } from '../core/projectConfig'
import type { VectorShape } from '../vector/model'

/** Cada risco do Pensa entra como uma forma independente e editável do Pinta. */
export function createPintaPensaSketch(
  id: string,
  name: string,
  strokes: Parameters<typeof faiscaSketchPaths>[0],
): VectorSpriteAsset {
  const frameSize = PINTA_LIMITS.maxFrameSize
  const drawing = createVectorSpriteAsset({ name, frameSize })
  const width = (frameSize * FAISCA_SKETCH_INK.width) / FAISCA_SKETCH_SPRITE_SIZE
  const shapes = faiscaSketchPaths(strokes, frameSize).map(
    (d): VectorShape => ({
      type: 'path',
      id: newId(),
      d,
      fill: 'none',
      stroke: { color: FAISCA_SKETCH_INK.color, width },
      opacity: 1,
      rotation: 0,
    }),
  )
  return {
    ...drawing,
    id,
    animations: drawing.animations.map((pose) => ({ ...pose, frames: [shapes] })),
  }
}
