import { KidsBand } from '@/components/kids/kids-band'
import { RoomBuilder } from '@/components/kids/room/room-builder'
import { bandVisual } from '@/lib/band-visual'
import { getAvatarReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { QUARTO_FAIXA, QuartoHeader } from './quarto-header'

export const dynamic = 'force-dynamic'

/**
 * "Meu quarto": a criança monta o quarto virtual (móveis/tema/personagem), arrasta as
 * peças e salva. O avatar dela aparece dentro do quarto. Sempre em sessão de perfil.
 */
export default async function QuartoPage() {
  const [avatarRes, platform] = await Promise.all([getAvatarReadonly(), getKidsPlatformContext()])
  const avatarPhotoUrl =
    avatarRes.status === 200 && avatarRes.body ? (avatarRes.body.photoUrl ?? null) : null

  // O Explorador (24/12/2026): o quarto encosta nas bordas, sem o respiro da faixa.
  if (bandVisual(platform.presentationBand) === 'explorador')
    return (
      <KidsBand tone="branco" innerClassName="max-w-none p-0 md:p-0 lg:p-0">
        <RoomBuilder />
      </KidsBand>
    )

  return (
    // Uma faixa só (27/10/2026), como o avatar: a seta e o título moram na barra de cima do
    // editor, e a faixa não tem o teto de largura das outras páginas (`QUARTO_FAIXA`): o quarto
    // ocupa a área toda e só encolhe quando o menu da esquerda abre.
    <KidsBand tone="lilas" innerClassName={QUARTO_FAIXA}>
      <RoomBuilder
        avatarPhotoUrl={avatarPhotoUrl}
        header={
          <QuartoHeader
            title={
              platform.presentationBand === 'realizador' ||
              platform.presentationBand === 'visionario'
                ? 'Meu ambiente 3D'
                : 'Meu quarto'
            }
          />
        }
      />
    </KidsBand>
  )
}
