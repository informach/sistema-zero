import { faceUrl } from '@sistemazero/core/character-face'
import { isAnimatedSpriteKind } from '../../core/project'
import { useEditor } from './editorContext'

export function FaceLayer({ vector = false }: { vector?: boolean }) {
  const face = useEditor((s) => (isAnimatedSpriteKind(s.asset) ? s.asset.carinha : null))
  const w = useEditor((s) => (isAnimatedSpriteKind(s.asset) ? s.asset.frameWidth : 0))
  const h = useEditor((s) => (isAnimatedSpriteKind(s.asset) ? s.asset.frameHeight : 0))
  if (!face) return null
  const src = faceUrl(face, 'normal', w, h)
  return vector ? (
    <image width={w} height={h} pointerEvents="none" href={src} />
  ) : (
    <img
      alt=""
      draggable={false}
      src={src}
      className="pointer-events-none absolute inset-0 w-full h-full"
    />
  )
}
