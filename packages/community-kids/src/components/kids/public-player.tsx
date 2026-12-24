'use client'
import { PublicPlayer as Shared } from '@sistemazero/member-shell/components/creator/public-player'
import { KidsCosmetics } from './cosmetics-presentation'
export function PublicPlayer({
  id,
  jogarJunto = null,
}: {
  id: string
  jogarJunto?: string | null
}) {
  return (
    <KidsCosmetics>
      <Shared id={id} brandLabel="Sistema Zero Kids" jogarJunto={jogarJunto} />
    </KidsCosmetics>
  )
}
