import { ageInFullYears } from '@sistemazero/core/age-bands'
import { muralExigePedido } from '@sistemazero/core/mural/pedidos'
import { pilotoMural } from '@sistemazero/core/mural/triagem'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { creationSourceFromServer } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import { MuralFechado } from '@/components/kids/explorador/convivio-fechado'
import { abrirDoEndereco } from '@/components/kids/explorador/convivio-tipos'
import { KidsLockedMural } from '@/components/kids/kids-locked-mural'
import { KidsSpaceViewClient } from '@/components/kids/kids-space-view-client'
import { MuralMostrarFaixas } from '@/components/kids/mural-mostrar-faixas'
import { bandTheme, bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { convivioDoMural } from '@/server/convivio'
import { checkCreativeToolsAccessReadonly, getChallengeReadonly } from '@/server/members'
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
export default async function MuralPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  // Posse do Estúdio Completo + RANK do aluno → "Fazer a minha versão" (remix) nos
  // cards (`loadRemixTier`). O tema do DESAFIO do mês alimenta a prateleira do topo — visível a
  // quem vê o Mural (participar é que exige Clube+Estúdio; ver não).
  const [session, challengeRes, remixTier, platform, mine] = await Promise.all([
    getSession(),
    getChallengeReadonly().catch(() => null),
    loadRemixTier(),
    getKidsPlatformContext(),
    shell.auth.getMyProfileReadonly().catch(() => null),
  ])
  // "Minha turma / Toda a faixa" (Arquiteto): só com uma turma da oficina ao vivo.
  const turma =
    bandTheme(platform.presentationBand) === 'arquiteto'
      ? await shell.members
          .getMyClassReadonly()
          .then((r) => r.status === 200 && Boolean(r.body?.classroom))
          .catch(() => false)
      : false
  const faixa = bandVisual(platform.presentationBand)
  // O Explorador já recebe as próprias criações na leitura de convívio.
  const convivio =
    faixa === 'explorador'
      ? await convivioDoMural(session, abrirDoEndereco(await searchParams))
      : null
  const profile = mine?.status === 200 ? mine.body?.profile : null
  const nascimento = profile?.id === session?.id ? profile?.birthDate : null
  const hoje = saoPauloDayKey()
  const idade = ageInFullYears(nascimento ?? '', hoje)
  const direto = pilotoMural(process.env)
  const mostrar = direto
    ? idade !== null && idade >= 0 && idade <= 17
    : muralExigePedido(nascimento, hoje)
  const [criacoes, pedidos, ferramentas] =
    !convivio && session?.kids?.kind === 'student' && !session.act && mostrar
      ? await Promise.all([
          criacoesParaMostrar(),
          direto ? [] : pedidosDoMural(),
          direto ? checkCreativeToolsAccessReadonly().catch(() => null) : null,
        ])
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
      lockedView={faixa === 'explorador' ? <MuralFechado /> : <KidsLockedMural />}
      unavailableTitle="Mural dos Criadores"
      remixTier={remixTier}
      challenge={challenge}
      turma={turma}
      construtor={jeitoDeProjeto(faixa)}
      faixa={faixa}
      convivio={convivio}
      mostrarNoMural={
        criacoes ? (
          <MuralMostrarFaixas
            viewerId={session?.id}
            fonte={creationSourceFromServer(ferramentas?.body?.creationSource)}
            criacoes={criacoes}
            pedidosIniciais={pedidos}
          />
        ) : null
      }
    />
  )
}
