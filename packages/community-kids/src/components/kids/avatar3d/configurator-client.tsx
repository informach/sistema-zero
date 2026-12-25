'use client'

import { AvatarConfiguratorClient as Shared } from '@sistemazero/member-shell/components/cosmetics/avatar3d/configurator-client'
import type { ComponentProps } from 'react'
import { useFaixa } from '../moldura/faixa'
import { arteDaFamilia } from '../moldura/familia'

export function AvatarConfiguratorClient(
  props: Omit<ComponentProps<typeof Shared>, 'faixa' | 'rostos' | 'skin'>,
) {
  const faixa = useFaixa()
  const rostos = {
    menina: arteDaFamilia('rosto-debinha', faixa),
    menino: arteDaFamilia('rosto-dede', faixa),
  }
  return <Shared {...props} faixa={faixa} rostos={rostos} />
}
