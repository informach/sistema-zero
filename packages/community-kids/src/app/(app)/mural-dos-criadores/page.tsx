import { MuralMostrarExplorador } from '@/components/kids/explorador/mural-mostrar'
import { KidsLockedMural } from '@/components/kids/kids-locked-mural'
import { KidsSpaceViewClient } from '@/components/kids/kids-space-view-client'
import { bandTheme, bandVisual } from '@/lib/band-visual'
import { getChallengeReadonly } from '@/server/members'
import { criacoesParaMostrar, pedidosDoMural } from '@/server/mural-pedidos'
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
  // Mural do Explorador (proposta visual de 11/12/2026): mostrar uma criação passa por um adulto. Os
  // jogos do Estúdio e os pedidos só são lidos nesta faixa; as outras publicam como sempre.
  const faixa = bandVisual(platform.presentationBand)
  const [criacoes, pedidos] =
    faixa === 'explorador'
      ? await Promise.all([criacoesParaMostrar(), pedidosDoMural()])
      : [null, null]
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
      construtor={platform.presentationBand === 'construtor'}
      faixa={faixa}
      mostrarNoMural={
        criacoes ? <MuralMostrarExplorador criacoes={criacoes} pedidosIniciais={pedidos} /> : null
      }
    />
  )
}
