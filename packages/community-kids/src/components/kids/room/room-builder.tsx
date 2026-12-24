'use client'

import { RoomBuilder as Shared } from '@sistemazero/member-shell/components/cosmetics/room/room-builder'
import { RoomBuilderViewExplorador } from '@sistemazero/member-shell/components/cosmetics/room/room-builder-view-explorador'
import { useRouter } from 'next/navigation'
import type { ComponentProps } from 'react'
import { bandVisual } from '@/lib/band-visual'
import { KidsCosmetics } from '../cosmetics-presentation'
import { usePlatformBand } from '../platform-supports'

export * from '@sistemazero/member-shell/components/cosmetics/room/room-builder'

/** O quarto do Explorador (24/12/2026): o mesmo editor, com a tela da faixa e a saída dela. */
function QuartoDoExplorador(
  props: Omit<ComponentProps<typeof RoomBuilderViewExplorador>, 'onSair'>,
) {
  const router = useRouter()
  return <RoomBuilderViewExplorador {...props} onSair={() => router.push('/perfil')} />
}

export function RoomBuilder(props: ComponentProps<typeof Shared>) {
  const explorador = bandVisual(usePlatformBand()) === 'explorador'
  return (
    <KidsCosmetics>
      <Shared
        {...props}
        {...(explorador ? { view: QuartoDoExplorador, gridOnlyWhenPlacing: true } : {})}
      />
    </KidsCosmetics>
  )
}
