import { KidsBand } from '@/components/kids/kids-band'
import { EspacoFechado, PerfilPublico } from '@/components/kids/mural/perfil-publico'
import { readPublicPortfolio } from '@/server/public-portfolio'
import { getPublicProfile } from '@/server/public-profile'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * O espaço de outra pessoa, só para quem entrou na plataforma (diferente de `/jogar`, que é aberto).
 * O `getPublicProfile` segue a escolha da família: fechado, apagado ou endereço errado são a mesma
 * página, que não diz qual dos três foi. Sem dados sensíveis.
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
  const [portfolio, session] = await Promise.all([
    readPublicPortfolio(profileId).catch(() => ({ status: 503, body: null })),
    getSession(),
  ])
  const viewerId = session?.id ?? ''
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <PerfilPublico
        key={`${viewerId}:${profile.profileId}`}
        profile={profile}
        portfolio={portfolio.body}
        viewerId={viewerId}
      />
    </KidsBand>
  )
}
