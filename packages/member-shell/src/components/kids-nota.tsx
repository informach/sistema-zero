import { Nota as NotaBase } from '@sistemazero/ui/kids'
import type { ComponentProps } from 'react'
import { ZappyOuvirButton } from './zappy-ouvir-button'

/**
 * A `Nota` com Ouvir. Fica fora do `kids-com-voz` porque recebe um ícone, que uma página do servidor
 * não consegue passar para um componente do navegador.
 */
export function Nota({
  ouvir,
  ...resto
}: Omit<ComponentProps<typeof NotaBase>, 'ouvir'> & { ouvir?: readonly string[] | null }) {
  return (
    <NotaBase
      {...resto}
      ouvir={ouvir?.length ? <ZappyOuvirButton textos={ouvir} compacto /> : null}
    />
  )
}
