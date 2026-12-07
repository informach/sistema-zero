import type { AgeBand } from '@sistemazero/core/age-bands'
import { inArray } from 'drizzle-orm'
import type { ClassRankingVisibilityReader } from '../../../application/class-ranking/class-ranking.service'
import type { Database } from './db'
import { learnerBandSnapshots } from './learner-band.schema'
import { parentControls } from './schema'

/** Trilhas por faixa (G1): a chave dos pais e a faixa do retrato dos alunos de uma turma. */
export class DrizzleClassRankingReader implements ClassRankingVisibilityReader {
  constructor(private readonly db: Pick<Database, 'select'>) {}

  async visibility(profileIds: readonly string[]) {
    const out = new Map<string, { ranking: boolean | null; band: AgeBand | null }>()
    if (profileIds.length === 0) return out
    const ids = [...profileIds]
    const [controls, bands] = await Promise.all([
      this.db
        .select({ profileId: parentControls.userId, ranking: parentControls.ranking })
        .from(parentControls)
        .where(inArray(parentControls.userId, ids)),
      this.db
        .select({ profileId: learnerBandSnapshots.profileId, band: learnerBandSnapshots.band })
        .from(learnerBandSnapshots)
        .where(inArray(learnerBandSnapshots.profileId, ids)),
    ])
    for (const id of ids) out.set(id, { ranking: null, band: null })
    for (const row of controls)
      out.set(row.profileId, { ...out.get(row.profileId)!, ranking: row.ranking })
    for (const row of bands) out.set(row.profileId, { ...out.get(row.profileId)!, band: row.band })
    return out
  }
}
