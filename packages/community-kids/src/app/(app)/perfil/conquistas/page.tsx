import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { Conquistas } from '@/components/kids/explorador/espaco/conquistas'
import { ParteNaoVeio } from '@/components/kids/explorador/espaco/parte-nao-veio'
import { KidsBand } from '@/components/kids/kids-band'
import { bandSteps } from '@/components/kids/my-bands'
import { bandName } from '@/lib/band-tracks'
import { conquistasDoExplorador, faltaPoucoPara } from '@/lib/conquistas-explorador'
import { exigirExplorador } from '@/server/explorador-espaco'
import { ageBandsReadonly, bandTracksReadonly, getGamificationReadonly } from '@/server/members'

export const dynamic = 'force-dynamic'

/** Minhas conquistas do Explorador. Nas outras faixas elas ficam no Meu espaço. */
export default async function ConquistasPage() {
  await exigirExplorador('/perfil')
  const [gam, tracks, catalog] = await Promise.all([
    getGamificationReadonly({ withRanking: true }).catch(() => null),
    bandTracksReadonly().catch(() => null),
    ageBandsReadonly().catch(() => null),
  ])
  const gamification = gam?.status === 200 ? (gam.body ?? null) : null
  if (!gamification)
    return (
      <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
        <ParteNaoVeio
          titulo="Minhas conquistas"
          frase="Suas conquistas não vieram agora."
          voltar={{ href: '/perfil', rotulo: 'Voltar para Meu espaço' }}
        />
      </KidsBand>
    )
  const comDias = parentShowsStreak(gamification)
  const { ganhas, faltam, total } = conquistasDoExplorador(gamification.badges, { comDias })
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <Conquistas
        ganhas={ganhas}
        faltam={faltam}
        total={total}
        faltaPouco={faltaPoucoPara(gamification, comDias)}
        faixas={(tracks ? bandSteps(tracks) : []).map((passo) => ({
          band: passo.band,
          estado: passo.state,
          nome: bandName(passo.band, catalog),
        }))}
      />
    </KidsBand>
  )
}
