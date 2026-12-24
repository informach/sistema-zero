import { notFound } from 'next/navigation'
import { PerfilPublico } from '@/components/kids/explorador/espaco/perfil-publico'
import { PublicProfileView } from '@/components/kids/public-profile-view'
import { bandVisual } from '@/lib/band-visual'
import { getKidsPlatformContext } from '@/server/platform-context'
import { readPublicPortfolio } from '@/server/public-portfolio'
import { getPublicProfile } from '@/server/public-profile'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Perfil PÚBLICO de uma criança, visível DENTRO da comunidade (esta página vive no
 * grupo `(app)` → exige sessão — NÃO é pública como `/jogar`). O `getPublicProfile`
 * GATEIA pela flag dos pais (opt-out → `notFound`). Sem dados sensíveis.
 */
export default async function PublicChildProfilePage({
  params,
}: {
  params: Promise<{ profileId: string }>
}) {
  const { profileId } = await params
  if (!UUID_RE.test(profileId)) notFound()
  const profile = await getPublicProfile(profileId)
  if (!profile) notFound()
  // As faixas (o herói no creme, o quarto, os jogos e as conquistas no lilás) moram na view.
  const [portfolio, session, { presentationBand }] = await Promise.all([
    readPublicPortfolio(profileId).catch(() => ({ status: 503, body: null })),
    getSession(),
    getKidsPlatformContext(),
  ])
  // Quem olha é do Explorador: a página no jeito da faixa, sem a posição no ranking.
  if (bandVisual(presentationBand) === 'explorador')
    return (
      <PerfilPublico
        key={`${session?.id ?? ''}:${profile.profileId}`}
        profile={profile}
        portfolio={portfolio.body}
        viewerId={session?.id ?? ''}
      />
    )
  return (
    <PublicProfileView profile={profile} portfolio={portfolio.body} viewerId={session?.id ?? ''} />
  )
}
