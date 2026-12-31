import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { readScoreboard } from '@sistemazero/member-shell/lib/scoreboard'
import { redirect } from 'next/navigation'
import { RankingELiga } from '@/components/kids/espaco/ranking'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { rankingShownFor } from '@/lib/gamification-label'
import { SITUACAO } from '@/lib/situacao-do-placar'
import { canOpenFreeStudio } from '@/lib/studio-cta'
import type { LeagueMeView } from '@/lib/types'
import {
  checkCreativeToolsAccessReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { rankingFrame } from '@/server/ranking-frame'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

// Só a leitura do perfil é pré-requisito da liga. As permissões do Estúdio
// são usadas no cartão do Mural e podem terminar em paralelo.
async function lerLigaDoPerfil() {
  const gamRes = await getGamificationReadonly({ purpose: 'required' }).catch(() => null)
  const gamification = gamRes?.status === 200 ? gamRes.body : null
  // A faixa e o controle da família já vieram com o menu. Não consultar a
  // liga desligada, nem transformar essa escolha em erro de carregamento.
  const resposta = rankingShownFor(gamification)
    ? await getLeagueReadonly().catch(() => null)
    : null
  const liga = gamification?.rankingNotInPlan
    ? { state: 'not-in-plan' as const }
    : !rankingShownFor(gamification)
      ? { state: 'hidden-by-parent' as const }
      : readScoreboard<LeagueMeView>(resposta)
  return { gamification, liga, tentarLiga: resposta?.status === 503 && !resposta.retryAfter }
}

export default async function RankingPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!session.activeProfile) redirect('/perfis')

  const [studioRes, { gamification, liga, tentarLiga }, unlocksRes] = await Promise.all([
    // Reutilizar as leituras do menu nesta requisição. O cartão de XP do Mural
    // ainda exige acesso ao Estúdio livre e as ferramentas da faixa.
    checkCreativeToolsAccessReadonly().catch(() => null),
    lerLigaDoPerfil(),
    getStudioUnlocksReadonly().catch(() => null),
  ])
  const quadro = rankingFrame({
    viewerId: session.id,
    ranking: null,
    league: liga.state === 'ok' ? liga.data : null,
    ...(gamification?.platform?.state === 'ready'
      ? { presentationBand: gamification.platform.presentationBand }
      : {}),
  })
  return (
    <>
      <FocusRefresh />
      <RankingELiga
        key={quadro.key}
        tentarLiga={tentarLiga}
        liga={{ situacao: SITUACAO[liga.state], dados: quadro.league }}
        faixaEsperada={
          gamification?.platform?.state === 'ready'
            ? gamification.platform.presentationBand
            : quadro.league?.band
        }
        podePublicar={canOpenFreeStudio(
          studioRes?.status === 200 && studioRes.body?.access?.['estudio-completo'] === true,
          learnerTools(gamification),
          unlocksRes,
        )}
      />
    </>
  )
}
