import { MuralFechado } from '@/components/kids/convivio/fechado'
import { abrirDoEndereco } from '@/components/kids/convivio/tipos'
import { KidsSpaceViewClient } from '@/components/kids/kids-space-view-client'
import { convivioDoMural } from '@/server/convivio'
import { getChallengeReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { loadRemixTier } from '@/server/remix-tier'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

const EQUIPE = new Set(['superadmin', 'admin', 'staff'])

/**
 * O Mural dos Criadores (servidor `mural-dos-criadores` do hub, no modo parede), nas sete faixas.
 * Quem entra é decidido pelo "Quem vê" do servidor no admin: sem acesso, o hub devolve o espaço
 * fechado e aparece `MuralFechado`. É um produto separado do Clube.
 */
export default async function MuralPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [session, challenge, remixTier, { presentationBand: faixa }, endereco] = await Promise.all([
    getSession(),
    // O tema do mês é visível a quem vê o Mural; participar é que exige o Clube e o Estúdio.
    getChallengeReadonly()
      .then((res) => (res.status === 200 ? (res.body?.challenge ?? null) : null))
      .catch(() => null),
    loadRemixTier(),
    getKidsPlatformContext(),
    searchParams,
  ])
  const [convivio, turma] = await Promise.all([
    convivioDoMural(session, faixa, abrirDoEndereco(endereco)),
    // "Minha turma", no Arquiteto: só para quem está numa turma da oficina ao vivo.
    faixa === 'arquiteto' &&
      shell.members
        .getMyClassReadonly()
        .then((res) => res.status === 200 && Boolean(res.body?.classroom))
        .catch(() => false),
  ])
  return (
    <KidsSpaceViewClient
      slug="mural-dos-criadores"
      viewerId={session?.id ?? ''}
      isStaff={Boolean(session && !session.kids && EQUIPE.has(session.role ?? ''))}
      mode="wall"
      lockedView={<MuralFechado />}
      remixTier={remixTier}
      challenge={challenge && { key: challenge.key, title: challenge.title }}
      turma={turma}
      convivio={convivio}
    />
  )
}
