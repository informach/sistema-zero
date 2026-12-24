import { rankingMonthName } from '@sistemazero/core/age-bands'
import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { readScoreboard } from '@sistemazero/member-shell/lib/scoreboard'
import { Trophy } from 'lucide-react'
import { redirect } from 'next/navigation'
import { LigaDoExplorador } from '@/components/kids/explorador/espaco/liga'
import { ConstrutorTopo } from '@/components/kids/explorador/explorador-parts'
import { FaiscaCabecalho } from '@/components/kids/faisca/faisca-parts'
import { FocusRefresh } from '@/components/kids/focus-refresh'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { backToSection } from '@/components/kids/nav'
import { bandName } from '@/lib/band-tracks'
import { bandTheme, bandVisual, jeitoDeProjeto } from '@/lib/band-visual'
import { canOpenFreeStudio } from '@/lib/studio-cta'
import type { LeagueMeView, RankingLeaderboardView } from '@/lib/types'
import {
  ageBandsReadonly,
  checkStudioAccessReadonly,
  getGamificationReadonly,
  getLeagueReadonly,
  getRankingReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { rankingFrame } from '@/server/ranking-frame'
import { getSession } from '@/server/session'
import { RankingHub } from './ranking-hub'

export const dynamic = 'force-dynamic'

export default async function RankingPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!session.activeProfile) redirect('/perfis')

  const [rankingRes, leagueRes, studioRes, gamRes, unlocksRes, catalog] = await Promise.all([
    getRankingReadonly({ limit: 20 }).catch(() => null),
    getLeagueReadonly().catch(() => null),
    // O jogo publicado no Mural só aparece como fonte de XP para quem abre o Estúdio
    // livre (posse do produto e o nível da jornada): produto vendido à parte não vira
    // caminho para quem não o tem. As duas buscas são as mesmas do layout (deduplicadas
    // por request) e, num soluço, o cartão só some.
    checkStudioAccessReadonly().catch(() => null),
    getGamificationReadonly().catch(() => null),
    getStudioUnlocksReadonly().catch(() => null),
    ageBandsReadonly().catch(() => null),
  ])
  // Lote 12: "fora do acesso desta conta" e "os pais desligaram o ranking" são recados neutros,
  // não "Placar em pausa".
  const rankingRead = readScoreboard<RankingLeaderboardView>(rankingRes)
  const leagueRead = readScoreboard<LeagueMeView>(leagueRes)
  const gamification = gamRes?.status === 200 ? gamRes.body : null
  const frame = rankingFrame({
    viewerId: session.id,
    ranking: rankingRead.state === 'ok' ? rankingRead.data : null,
    league: leagueRead.state === 'ok' ? leagueRead.data : null,
    ...(gamification?.platform?.state === 'ready'
      ? { presentationBand: gamification.platform.presentationBand }
      : {}),
  })
  const { ranking, league } = frame
  // Trilhas por faixa (G1): o placar é o da faixa de quem vê; o mês é o do ranking lido.
  const band = ranking?.band ?? league?.band ?? gamification?.platform?.presentationBand ?? null
  const bandLabel = band ? bandName(band, catalog) : null
  const month = rankingMonthName(ranking?.monthKey)
  const canPublish = canOpenFreeStudio(
    studioRes?.status === 200 && studioRes.body?.access?.['estudio-completo'] === true,
    learnerTools(gamification),
    unlocksRes,
  )

  const visual = bandVisual(band)
  // O Explorador tem a liga em uma tela própria (proposta de 24/12/2026): a liga primeiro, a linha
  // de quem sobe na lista e o recado da família quando está desligada.
  if (visual === 'explorador') {
    const desligada =
      rankingRead.state === 'hidden-by-parent' || leagueRead.state === 'hidden-by-parent'
    const fora = rankingRead.state === 'not-in-plan' || leagueRead.state === 'not-in-plan'
    const conferir =
      rankingRead.state === 'classification-required' ||
      leagueRead.state === 'classification-required'
    return (
      <>
        <FocusRefresh />
        <LigaDoExplorador
          key={frame.key}
          estado={desligada ? 'desligada' : fora ? 'fora' : conferir ? 'conferir' : 'ok'}
          ranking={ranking}
          liga={league}
          podePublicar={canPublish}
        />
      </>
    )
  }
  const frase = `No ranking do mês vale o XP confirmado de ${month ?? 'cada mês'}. Na sua liga, a disputa recomeça toda semana. Você disputa com quem também está na ${bandLabel ? `faixa ${bandLabel}` : 'sua faixa'}.`
  return (
    <>
      <FocusRefresh />
      {/* O hub traz as próprias faixas: as abas moram na faixa creme do cabeçalho e
          mudam o conteúdo da faixa de baixo, então o estado precisa estar nas duas. */}
      <RankingHub
        key={frame.key}
        header={
          jeitoDeProjeto(visual) ? (
            <ConstrutorTopo titulo="Ranking e liga" frase={frase} />
          ) : visual ? (
            <FaiscaCabecalho titulo="Ranking" fala={['Ranking dos Criadores', frase]} />
          ) : (
            <KidsPageHeader
              back={backToSection('/ranking')}
              eyebrow={bandLabel ? `Placar da faixa ${bandLabel}` : 'Placar da sua faixa'}
              eyebrowIcon={Trophy}
              title="Ranking dos Criadores"
              subtitle={frase}
            />
          )
        }
        initialRanking={ranking}
        league={league}
        rankingReview={rankingRead.state === 'classification-required'}
        leagueReview={leagueRead.state === 'classification-required'}
        rankingOutside={rankingRead.state === 'not-in-plan'}
        leagueOutside={leagueRead.state === 'not-in-plan'}
        hiddenByParent={
          rankingRead.state === 'hidden-by-parent' || leagueRead.state === 'hidden-by-parent'
        }
        canPublish={canPublish}
        bandLabel={bandLabel}
        // As divisões e a zona de subida marcada: Construtor, Inventor e Arquiteto.
        divisoes={jeitoDeProjeto(bandVisual(band)) || bandTheme(band) === 'arquiteto'}
        descida={jeitoDeProjeto(bandVisual(band))}
      />
    </>
  )
}
