/**
 * Um desenho de pixel numa tela pequena (miniatura da barra, quadros, festa, prévias do Conferir e
 * dos contextos do Arquiteto). Pinta 1:1 e a folha de estilo amplia sem suavizar
 * (`image-rendering: pixelated`). No happy-dom não há canvas 2D: o elemento existe, sem pintura.
 */

import type { CharacterFace } from '@sistemazero/core/character-face'
import { type JSX, useEffect, useRef } from 'react'
import type { PintaBitmap } from '../../../../core/project'
import { paintCharacter } from '../../../../pixel/render'

export function PixelImagem({
  face,
  bitmap,
  colors,
  fundo,
  rotulo,
  className,
}: {
  face?: CharacterFace | undefined
  bitmap: PintaBitmap | null
  colors: readonly string[]
  /** A cor atrás do desenho (o céu de uma prévia); sem ela, transparente. */
  fundo?: string
  /** Com rótulo vira imagem com nome; sem ele é enfeite (`aria-hidden`). */
  rotulo?: string
  className?: string
}): JSX.Element {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    if (bitmap) {
      return paintCharacter(canvas, bitmap, colors, face)
    }
    try {
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
    } catch {
      // Sem canvas 2D (happy-dom): nada a limpar.
    }
  }, [bitmap, colors, face])
  return (
    <canvas
      ref={ref}
      className={`pin-pixel-imagem${className ? ` ${className}` : ''}`}
      style={fundo ? { background: fundo } : undefined}
      width={bitmap?.width ?? 1}
      height={bitmap?.height ?? 1}
      {...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true })}
    />
  )
}
