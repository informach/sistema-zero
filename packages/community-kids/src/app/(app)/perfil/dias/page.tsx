import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { redirect } from 'next/navigation'
import { DiasSeguidos } from '@/components/kids/explorador/espaco/dias-seguidos'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { PaginaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { voltarPara } from '@/components/kids/nav'
import { exigirExplorador } from '@/server/explorador-espaco'
import { getGamificationReadonly } from '@/server/members'

export const dynamic = 'force-dynamic'

/** Dias seguidos e férias do Explorador. Com a sequência escondida pela família, não existe. */
export default async function DiasPage() {
  const session = await exigirExplorador('/perfil')
  const gam = await getGamificationReadonly({ withRanking: true }).catch(() => null)
  const gamification = gam?.status === 200 ? (gam.body ?? null) : null
  if (gamification && !parentShowsStreak(gamification)) redirect('/perfil')
  const voltar = voltarPara('/perfil')
  if (!gamification)
    return (
      <PaginaNaoVeio
        pagina="Dias seguidos"
        titulo="Os seus dias não vieram agora"
        frase="Está tudo guardado."
      />
    )
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-7">
      <AltoDaPagina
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
    </KidsBand>
  )
}
