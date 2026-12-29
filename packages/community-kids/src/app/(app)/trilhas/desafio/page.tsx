import type { LearnerChallengeItemView } from '@sistemazero/core/band-tracks'
import { redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { Desafio } from '@/components/kids/trilha/desafio'
import { areaName, bandName, challengeGroups, nomeCurtoDaTrilha } from '@/lib/band-tracks'
import { desafioDoDestaque } from '@/lib/trilha'
import { ageBandsReadonly, bandTracksReadonly, getMyCourseReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** As "Situações e mudanças" moram no curso do desafio. Sem elas, a página abre do mesmo jeito. */
async function situacoesDo(item: LearnerChallengeItemView | undefined): Promise<string[]> {
  if (item?.kind !== 'course' || !item.slug) return []
  const curso = await getMyCourseReadonly(item.slug).catch(() => null)
  return curso?.status === 200 && curso.body?.viewMode === 'study'
    ? (curso.body.situations ?? [])
    : []
}

/**
 * Os desafios da faixa seguinte. `?trilha=` escolhe por qual matéria começar; sem ele, a primeira.
 * O dobro de XP e moedas é do Members.
 */
export default async function DesafioPage({
  searchParams,
}: {
  searchParams: Promise<{ trilha?: string }>
}) {
  if (!(await getSession())) redirect('/login')
  const [{ trilha }, view, catalogo, plataforma] = await Promise.all([
    searchParams,
    bandTracksReadonly('required'),
    ageBandsReadonly(),
    getKidsPlatformContext(),
  ])
  if (!view) throw new Error('Não foi possível abrir os desafios agora. Tente de novo.')
  const grupos = challengeGroups(view)
  const atual = grupos.find((grupo) => grupo.trackId === trilha) ?? grupos[0]
  if (!atual) redirect('/trilhas')
  const faixa = plataforma.presentationBand ?? 'construtor'
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <Desafio
        faixa={faixa}
        daFaixa={view.challenges ? bandName(view.challenges.band, catalogo) : 'seguinte'}
        nivelPara={view.band.band}
        grupos={[atual, ...grupos.filter((grupo) => grupo !== atual)].map((grupo) => ({
          id: grupo.trackId,
          nome: areaName(grupo.areaSlug, catalogo) ?? nomeCurtoDaTrilha(grupo.trackName),
          areaSlug: grupo.areaSlug,
          itens: grupo.items,
        }))}
        situacoes={
          faixa === 'arquiteto' ? await situacoesDo(desafioDoDestaque(atual.items)) : undefined
        }
      />
    </KidsBand>
  )
}
