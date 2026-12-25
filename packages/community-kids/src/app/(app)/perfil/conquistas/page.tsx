import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { Selo } from '@sistemazero/member-shell/components/kids'
import { learnerTools } from '@sistemazero/member-shell/lib/learner-tools'
import { drawersForBlocks } from '@sistemazero/member-shell/server/studio-unlocks'
import { Medal } from 'lucide-react'
import { Conquistas } from '@/components/kids/espaco/conquistas'
import { MinhasFaixas } from '@/components/kids/espaco/faixas'
import { MinhasFerramentas } from '@/components/kids/espaco/ferramentas'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { PaginaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { voltarPara } from '@/components/kids/nav'
import { completedTracks } from '@/lib/band-tracks'
import { faltaPoucoPara, lerConquistas } from '@/lib/conquistas'
import { minhasFaixas } from '@/lib/minhas-faixas'
import { canOpenFreeStudio } from '@/lib/studio-cta'
import {
  ageBandsReadonly,
  bandTracksReadonly,
  checkStudioAccessReadonly,
  getGamificationReadonly,
  getStudioUnlocksReadonly,
} from '@/server/members'
import { exigirMeuEspaco } from '@/server/meu-espaco'

export const dynamic = 'force-dynamic'

/** Minhas conquistas, do Explorador em diante. Na Faísca elas ficam no Meu espaço. */
export default async function ConquistasPage() {
  const { faixa } = await exigirMeuEspaco()
  const comFerramentas = faixa !== 'explorador'
  const [gam, trilhas, catalogo, blocos, estudio] = await Promise.all([
    getGamificationReadonly({ withRanking: true }).catch(() => null),
    bandTracksReadonly().catch(() => null),
    ageBandsReadonly().catch(() => null),
    comFerramentas ? getStudioUnlocksReadonly().catch(() => null) : null,
    comFerramentas ? checkStudioAccessReadonly().catch(() => null) : null,
  ])
  const gamification = gam?.status === 200 ? (gam.body ?? null) : null
  if (!gamification)
    return (
      <PaginaNaoVeio
        pagina="Minhas conquistas"
        titulo="Suas conquistas não vieram agora"
        frase="Está tudo guardado."
      />
    )
  const comDias = parentShowsStreak(gamification)
  const { ganhas, total } = lerConquistas(gamification.badges, {
    comDias,
    comProximaFaixa: faixa !== 'realizador',
  })
  // Ter o Estúdio decide se a parte existe; estar com o livre aberto decide se há o caminho.
  const temEstudio = estudio?.status === 200 && estudio.body?.access?.['estudio-completo'] === true
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo="Minhas conquistas"
        frase="O que você já ganhou e o que falta."
        fala={['Minhas conquistas', 'Veja o que você já ganhou e o que ainda dá para descobrir.']}
        voltar={voltarPara('/perfil')}
      >
        <Selo tipo="premio" icone={Medal} className="whitespace-nowrap">
          {ganhas.length} de {total}
        </Selo>
      </AltoDaPagina>
      <Conquistas
        medalhas={gamification.badges}
        comDias={comDias}
        dias={gamification.streak.current}
        trilhas={
          trilhas ? completedTracks(trilhas).map(({ id, name }) => ({ id, nome: name })) : null
        }
        faltaPouco={faltaPoucoPara(gamification, comDias)}
      />
      {trilhas ? <MinhasFaixas faixas={minhasFaixas(trilhas, catalogo)} /> : null}
      {temEstudio ? (
        <MinhasFerramentas
          gavetas={drawersForBlocks(blocos?.status === 200 ? (blocos.body?.blocks ?? []) : [])}
          abreOEstudio={canOpenFreeStudio(true, learnerTools(gamification), blocos)}
        />
      ) : null}
    </KidsBand>
  )
}
