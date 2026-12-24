'use client'

import { AvatarConfiguratorClient as Shared } from '@sistemazero/member-shell/components/cosmetics/avatar3d/configurator-client'
import type { ComponentProps } from 'react'
import { bandVisual } from '@/lib/band-visual'
import { KidsCosmetics } from '../cosmetics-presentation'
import { usePlatformBand } from '../platform-supports'

export * from '@sistemazero/member-shell/components/cosmetics/avatar3d/configurator-client'

const ROSTOS = {
  menina: '/ilustra/debinha-flat-rosto.webp',
  menino: '/ilustra/dede-flat-rosto.webp',
}

export function AvatarConfiguratorClient(props: ComponentProps<typeof Shared>) {
  const explorador = bandVisual(usePlatformBand()) === 'explorador'
  return (
    <KidsCosmetics>
      <Shared {...props} {...(explorador ? { visual: 'explorador', rostos: ROSTOS } : {})} />
    </KidsCosmetics>
  )
}
