import { KidsLockedMural } from '@/components/kids/kids-locked-mural'
import { KidsSpaceViewClient } from '@/components/kids/kids-space-view-client'
import { bandTheme } from '@/lib/band-visual'
import { getChallengeReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { loadRemixTier } from '@/server/remix-tier'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const dynamic = 'force-dynamic'

/**
 * Mural dos Criadores — vitrine de projetos (servidor `mural-dos-criadores`, modo wall).
 * Mesma régua do Clube: o ACESSO é o **"Quem vê"** do servidor no hub (admin). Sem acesso,
 * o hub devolve BLOQUEADO (teaser) e mostramos `KidsLockedMural`. O Mural é independente
 * do Clube (produto próprio, dado de bônus no desafio do 1º jogo).
 */
export default async function MuralPage() {
  // Posse do Estúdio Completo + RANK do aluno → "Fazer a minha versão" (remix) nos
  // cards (`loadRemixTier`). O tema do DESAFIO do mês alimenta a prateleira do topo — visível a
  // quem vê o Mural (participar é que exige Clube+Estúdio; ver não).
  const [session, challengeRes, remixTier, platform] = await Promise.all([
    getSession(),
    getChallengeReadonly().catch(() => null),
    loadRemixTier(),
    getKidsPlatformContext(),
  ])
  // "Minha turma / Toda a faixa" (Arquiteto): só com uma turma da oficina ao vivo.
  const turma =
    bandTheme(platform.presentationBand) === 'arquiteto'
      ? await shell.members
          .getMyClassReadonly()
          .then((r) => r.status === 200 && Boolean(r.body?.classroom))
          .catch(() => false)
      : false
  const challenge =
    challengeRes?.status === 200 && challengeRes.body
      ? {
          key: challengeRes.body.challenge.key,
          title: challengeRes.body.challenge.title,
          emoji: challengeRes.body.challenge.emoji,
        }
      : null
  return (
    <KidsSpaceViewClient
      slug="mural-dos-criadores"
      viewerId={session?.id ?? ''}
      isStaff={Boolean(
        session && !session.kids && ['superadmin', 'admin', 'staff'].includes(session.role ?? ''),
      )}
      mode="wall"
      lockedView={<KidsLockedMural />}
      unavailableTitle="Mural dos Criadores"
      remixTier={remixTier}
      challenge={challenge}
      turma={turma}
    />
  )
}
