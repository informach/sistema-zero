'use client'

import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import { EdiAnimation } from '@sistemazero/edisvg/react'
import { useMenosMovimento } from '@sistemazero/member-shell/lib/use-menos-movimento'

/**
 * A animação da unidade pequena, ao lado do cabeçalho (Marco B, B6): nas listas da trilha (Arquiteto,
 * Visionário, Realizador e a Lista das outras faixas). O `EdiAnimation` já mostra só o pôster com
 * "reduzir movimento" do aparelho e sem dados; sem animação, nada.
 * Com o "Menos movimento" dos Apoios, só a imagem parada.
 */
export function UnitAnimationThumb({
  animation,
  className = 'size-24',
}: {
  animation: ModuleAnimation | null | undefined
  className?: string
}) {
  const parado = useMenosMovimento()
  if (!animation) return null
  const ratio = animation.poster.width / Math.max(1, animation.poster.height)
  return (
    <span aria-hidden data-unit-animation className={`relative shrink-0 ${className}`}>
      {parado ? (
        <img
          src={animation.poster.url}
          alt=""
          width={animation.poster.width}
          height={animation.poster.height}
          className="size-full"
          style={{ position: 'absolute', inset: 0, aspectRatio: String(ratio) }}
        />
      ) : (
        <EdiAnimation
          key={animation.url}
          src={animation.url}
          poster={animation.poster.url}
          width={animation.poster.width}
          height={animation.poster.height}
          className="size-full"
          style={{ position: 'absolute', inset: 0, aspectRatio: String(ratio) }}
        />
      )}
    </span>
  )
}
