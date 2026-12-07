import type { AgeBand } from '@sistemazero/core/age-bands'
import type { SchoolClassRankingResponse } from '@sistemazero/core/institutions'
import { parentRankingShown } from '@sistemazero/core/parent-controls'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { monthBoundsUtc, monthlyPeriodKey } from '../../domain/gamification/missions'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'

/**
 * O que decide se cada aluno pode aparecer: a escolha dos pais e a faixa pela IDADE do retrato
 * (decisão de 07/12/2026: a faixa da turma não liga o ranking de ninguém).
 */
export interface ClassRankingVisibilityReader {
  visibility(
    profileIds: readonly string[],
  ): Promise<Map<string, { ranking: boolean | null; ageBand: AgeBand | null }>>
}

/**
 * Trilhas por faixa (G1): o ranking da turma. O serviço das escolas já conferiu quem vê, a turma e
 * se a escola ligou o ranking dela; aqui entram só os alunos ativos da turma. Soma o XP do mês (São
 * Paulo) no ledger e devolve só quem pode aparecer (`parentRankingShown`: a chave dos pais, com o
 * padrão pela faixa da idade; sem idade conhecida, fora), com a posição de competição. Quem não pode aparecer não ocupa posição.
 */
export class ClassRankingService {
  constructor(
    private readonly deps: {
      xp: Pick<GamificationRepository, 'sumWeeklyXp'>
      visibility: ClassRankingVisibilityReader
      clock: () => Date
    },
  ) {}

  async rank(
    profileIds: readonly string[],
    viewerProfileId: string | null = null,
  ): Promise<SchoolClassRankingResponse> {
    const ids = [...new Set(profileIds.map((id) => id.toLowerCase()))]
    const viewer = viewerProfileId?.toLowerCase() ?? null
    const monthKey = monthlyPeriodKey(localDateSaoPaulo(this.deps.clock()))
    const { from, to } = monthBoundsUtc(monthKey)
    const [visibility, xp] = await Promise.all([
      this.deps.visibility.visibility(ids),
      this.deps.xp.sumWeeklyXp('kids', ids, from, to),
    ])
    const visible = new Set(
      ids.filter((id) => {
        const facts = visibility.get(id)
        return parentRankingShown(facts ?? null, facts?.ageBand ?? null)
      }),
    )
    const shown = [...visible]
      .map((profileId) => ({ profileId, xp: xp.get(profileId) ?? 0 }))
      .sort((a, b) => b.xp - a.xp || a.profileId.localeCompare(b.profileId))
    let position = 0
    let previous: number | null = null
    const entries = shown.map((entry, index) => {
      if (previous === null || entry.xp !== previous) {
        position = index + 1
        previous = entry.xp
      }
      return { ...entry, position }
    })
    return {
      monthKey,
      entries,
      hiddenCount: ids.length - visible.size,
      viewerShown: viewer === null ? null : visible.has(viewer),
    }
  }
}
