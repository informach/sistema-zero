import { cn } from '@/lib/cn'

function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words
  return letters.map((word) => word?.[0]?.toUpperCase() ?? '').join('') || '?'
}

/**
 * A foto de outra pessoa (ou as iniciais): ranking, liga, Mural, Clube e o perfil público. A foto é
 * decorativa: o nome da pessoa está escrito ao lado. Trilhas por faixa (U2): o anel da etapa da
 * Jornada adulta saiu com ela.
 */
export function PersonFace({
  name,
  photoUrl,
  className,
}: {
  name: string
  photoUrl?: string | null
  className?: string
}) {
  const face = cn(
    'inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full',
    className,
  )
  return photoUrl ? (
    <img
      src={photoUrl}
      alt=""
      className={cn(face, 'bg-(--acao-tint) object-cover')}
      loading="lazy"
    />
  ) : (
    <span aria-hidden="true" className={cn(face, 'bg-primary font-bold text-primary-foreground')}>
      {initialsOf(name)}
    </span>
  )
}
