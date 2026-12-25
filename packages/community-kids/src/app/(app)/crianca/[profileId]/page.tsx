import { KidsBand } from '@/components/kids/kids-band'
import { EspacoFechado, PerfilPublico } from '@/components/kids/mural/perfil-publico'
import { PublicProfileView } from '@/components/kids/public-profile-view'
import { bandVisual, jeitoPequeno } from '@/lib/band-visual'
import { getKidsPlatformContext } from '@/server/platform-context'
import { readPublicPortfolio } from '@/server/public-portfolio'
import { getPublicProfile } from '@/server/public-profile'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Perfil PÚBLICO de uma criança, visível DENTRO da comunidade (esta página vive no
 * grupo `(app)` → exige sessão — NÃO é pública como `/jogar`). O `getPublicProfile`
 * GATEIA pela escolha da família: fechado, apagado ou endereço errado são a MESMA página, que não diz
 * qual dos três foi. Sem dados sensíveis.
 */
export default async function PublicChildProfilePage({
  params,
}: {
  params: Promise<{ profileId: string }>
}) {
  const { profileId } = await params
  const profile = UUID_RE.test(profileId) ? await getPublicProfile(profileId) : null
  if (!profile)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
        <EspacoFechado />
      </KidsBand>
    )
  // As faixas (o herói no creme, o quarto, os jogos e as conquistas no lilás) moram na view.
  const [portfolio, session, { presentationBand }] = await Promise.all([
    readPublicPortfolio(profileId).catch(() => ({ status: 503, body: null })),
    getSession(),
    getKidsPlatformContext(),
  ])
  // Quem olha é da Faísca ou do Explorador: só o rosto, os jogos e o quarto, sem a posição no ranking.
  if (jeitoPequeno(bandVisual(presentationBand)))
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
        <PerfilPublico
          key={`${session?.id ?? ''}:${profile.profileId}`}
          profile={profile}
          portfolio={portfolio.body}
          viewerId={session?.id ?? ''}
        />
      </KidsBand>
    )
  return (
    <PublicProfileView profile={profile} portfolio={portfolio.body} viewerId={session?.id ?? ''} />
  )
}
