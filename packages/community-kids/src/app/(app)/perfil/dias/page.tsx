import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { redirect } from 'next/navigation'
import { DiasSeguidos } from '@/components/kids/espaco/dias'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { PaginaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { voltarPara } from '@/components/kids/nav'
import { meuFogo } from '@/lib/meu-fogo'
import { getGamificationReadonly } from '@/server/members'
import { exigirMeuEspaco } from '@/server/meu-espaco'

export const dynamic = 'force-dynamic'

/** Dias seguidos e férias, do Explorador em diante. Escondidos pela família, não existem. */
export default async function DiasPage() {
  const { session } = await exigirMeuEspaco()
  const gam = await getGamificationReadonly({ purpose: 'required' }).catch(() => null)
  const gamification = gam?.status === 200 ? (gam.body ?? null) : null
  if (gamification && !parentShowsStreak(gamification)) redirect('/perfil')
  if (!gamification)
    return (
      <PaginaNaoVeio
        pagina="Dias seguidos"
        titulo="Os seus dias não vieram agora"
        frase="Está tudo guardado."
      />
    )
  const fogo = meuFogo(gamification.streak)
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo="Dias seguidos"
        frase={
          fogo.deFerias
            ? undefined
            : 'Uma parte de aula, uma atividade ou uma criação já acende o fogo do dia.'
        }
        fala={['Dias seguidos', 'Veja o seu fogo. Se for viajar, dá para guardar ele.']}
        voltar={voltarPara('/perfil')}
      />
      <DiasSeguidos fogo={fogo} somenteLeitura={isReadonlyImpersonation(session)} />
    </KidsBand>
  )
}
