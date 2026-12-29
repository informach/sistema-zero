import type { AgeBand } from '@sistemazero/core/age-bands'
import { inArray } from 'drizzle-orm'
import type { ClassRankingVisibilityReader } from '../../../application/class-ranking/class-ranking.service'
import type { Database } from './db'
import { learnerBandSnapshots } from './learner-band.schema'
import { parentControls } from './schema'

/**
 * Trilhas por faixa (G1): a chave dos pais e a faixa pela IDADE do retrato dos alunos de uma turma
 * (o padrão do ranking segue a idade, decisão de 07/12/2026).
 */
export class DrizzleClassRankingReader implements ClassRankingVisibilityReader {
  constructor(private readonly db: Pick<Database, 'select'>) {}

  async visibility(profileIds: readonly string[]) {
    const out = new Map<string, { ranking: boolean | null; ageBand: AgeBand | null }>()
    if (profileIds.length === 0) return out
    const ids = [...profileIds]
    const [controls, bands] = await Promise.all([
      this.db
        .select({ profileId: parentControls.userId, ranking: parentControls.ranking })
        .from(parentControls)
        .where(inArray(parentControls.userId, ids)),
      this.db
        .select({
          profileId: learnerBandSnapshots.profileId,
          ageBand: learnerBandSnapshots.ageBand,
        })
        .from(learnerBandSnapshots)
        .where(inArray(learnerBandSnapshots.profileId, ids)),
    ])
    for (const id of ids) out.set(id, { ranking: null, ageBand: null })
    for (const row of controls)
      out.set(row.profileId, { ...out.get(row.profileId)!, ranking: row.ranking })
    for (const row of bands)
      out.set(row.profileId, { ...out.get(row.profileId)!, ageBand: row.ageBand })
    return out
  }
}
