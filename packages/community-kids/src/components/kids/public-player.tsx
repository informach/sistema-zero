'use client'
import { PublicPlayer as Shared } from '@sistemazero/member-shell/components/creator/public-player'
import { KidsCosmetics } from './cosmetics-presentation'
import { EstadosDaFaixaKids } from './faixa/estados-da-faixa-kids'
export function PublicPlayer({ id }: { id: string }) {
  return (
    <KidsCosmetics>
      <EstadosDaFaixaKids>
        <Shared id={id} brandLabel="Sistema Zero Kids" />
      </EstadosDaFaixaKids>
    </KidsCosmetics>
  )
}
