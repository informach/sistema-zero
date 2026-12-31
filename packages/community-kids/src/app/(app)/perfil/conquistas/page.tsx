import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { Selo } from '@sistemazero/member-shell/components/kids'
import { Medal } from 'lucide-react'
import { Suspense } from 'react'
import { Conquistas } from '@/components/kids/espaco/conquistas'
import { MinhasFaixas } from '@/components/kids/espaco/faixas'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { PaginaNaoVeio } from '@/components/kids/moldura/nao-abriu'
import { voltarPara } from '@/components/kids/nav'
import { completedTracks } from '@/lib/band-tracks'
import { faltaPoucoPara, lerConquistas } from '@/lib/conquistas'
import { minhasFaixas } from '@/lib/minhas-faixas'
import { ageBandsReadonly, bandTracksReadonly, getGamificationReadonly } from '@/server/members'
import { exigirMeuEspaco } from '@/server/meu-espaco'
import { BlocosDoPerfil, lerBlocosDoPerfil } from '../blocos'

export const dynamic = 'force-dynamic'

/** Minhas conquistas, do Explorador em diante. Na Faísca elas ficam no Meu espaço. */
export default async function ConquistasPage() {
  const { faixa } = await exigirMeuEspaco()
  const leitura = lerBlocosDoPerfil()
  const [gam, trilhas, catalogo] = await Promise.all([
    getGamificationReadonly({ purpose: 'required' }).catch(() => null),
    bandTracksReadonly().catch(() => null),
    ageBandsReadonly().catch(() => null),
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
      <Suspense fallback={null}>
        <BlocosDoPerfil faixa={faixa} leitura={leitura} gamification={gamification} />
      </Suspense>
    </KidsBand>
  )
}
