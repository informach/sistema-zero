'use client'
import { PublicPlayer as Shared } from '@sistemazero/member-shell/components/creator/public-player'
import { KidsCosmetics } from './cosmetics-presentation'
import { EstadosDaFaixaKids } from './moldura/estados-da-faixa-kids'
export function PublicPlayer({
  id,
  jogarJunto = null,
}: {
  id: string
  jogarJunto?: string | null
}) {
  return (
    <KidsCosmetics>
      <EstadosDaFaixaKids>
        <Shared id={id} brandLabel="Sistema Zero Kids" jogarJunto={jogarJunto} />
      </EstadosDaFaixaKids>
    </KidsCosmetics>
  )
}
