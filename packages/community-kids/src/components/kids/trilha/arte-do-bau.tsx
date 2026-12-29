'use client'

import { useState } from 'react'
import { cn } from '@/lib/cn'
import { ChestAnimation } from '../chest-animation'
import { ChestIcon } from '../chest-icon'

/**
 * O baú do ediSVG. Quando o prêmio chega do servidor, a tampa abre com a animação da própria arte e
 * só então `onAberto` é chamado. Se a animação não carregou a tempo, o desenho dá uma sacudida e
 * avisa no fim dela: nenhuma espera é contada no relógio.
 */
export function ArteDoBau({
  aberto,
  abrindo,
  podeAbrir,
  onAberto,
}: {
  aberto: boolean
  abrindo: boolean
  /** Só o baú que abre carrega a animação. */
  podeAbrir: boolean
  onAberto: () => void
}) {
  const [pronta, setPronta] = useState(false)
  const sacode = abrindo && !pronta
  return (
    <span
      aria-hidden
      className="kz-bau-arte"
      data-sacode={sacode || undefined}
      data-parado={abrindo || pronta || undefined}
      onAnimationEnd={(evento) => {
        // A flutuação de repouso não termina; a sacudida, sim, e é ela que conta.
        if (sacode && evento.target === evento.currentTarget) onAberto()
      }}
    >
      <ChestIcon open={aberto} className={cn('size-full', pronta && !aberto && 'opacity-0')} />
      {podeAbrir || abrindo ? (
        <ChestAnimation
          opening={abrindo && pronta}
          opened={aberto}
          onReady={() => setPronta(true)}
          onFailed={() => setPronta(false)}
          onOpened={onAberto}
        />
      ) : null}
    </span>
  )
}
