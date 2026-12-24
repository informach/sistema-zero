import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { redirect } from 'next/navigation'
import { DiasSeguidos } from '@/components/kids/explorador/espaco/dias-seguidos'
import { ParteNaoVeio } from '@/components/kids/explorador/espaco/parte-nao-veio'
import { EspacoTopo } from '@/components/kids/explorador/espaco/pecas'
import { KidsBand } from '@/components/kids/kids-band'
import { exigirExplorador } from '@/server/explorador-espaco'
import { getGamificationReadonly } from '@/server/members'

export const dynamic = 'force-dynamic'

/** Dias seguidos e férias do Explorador. Com a sequência escondida pela família, não existe. */
export default async function DiasPage() {
  const session = await exigirExplorador('/perfil')
  const gam = await getGamificationReadonly({ withRanking: true }).catch(() => null)
  const gamification = gam?.status === 200 ? (gam.body ?? null) : null
  if (gamification && !parentShowsStreak(gamification)) redirect('/perfil')
  const voltar = { href: '/perfil', rotulo: 'Voltar para Meu espaço' }
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      {gamification ? (
        <>
          <EspacoTopo
            titulo="Dias seguidos"
            fala={['Dias seguidos', 'Veja o seu fogo. Se for viajar, dá para guardar ele.']}
            voltar={voltar}
          />
          <DiasSeguidos
            atual={gamification.streak.current}
            recorde={gamification.streak.best}
            semana={gamification.streak.weekDays ?? []}
            protetores={gamification.streak.freezesAvailable ?? 0}
            deFerias={gamification.streak.onVacation ?? false}
            feriasAte={gamification.streak.vacationUntil ?? null}
            somenteLeitura={isReadonlyImpersonation(session)}
          />
        </>
      ) : (
        <ParteNaoVeio
          titulo="Dias seguidos"
          frase="Os seus dias não vieram agora."
          voltar={voltar}
        />
      )}
    </KidsBand>
  )
}
