import {
  ADULT_AGE_BAND,
  type AgeBand,
  type ProfileAgeBandsResponse,
  ProfileAgeBandsResponseSchema,
} from '@sistemazero/core/age-bands'
import { DomainError } from '@sistemazero/core/errors'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { saoPauloMidnight } from '@sistemazero/core/time'
import { canonicalJson } from '../shared/stable-json'
import type { CurrentCohortEvidence } from './current-cohort'
import { localDateSaoPaulo } from './gamification'

export function cohortProfileIds(evidence: CurrentCohortEvidence): string[] {
  evidence.assertCurrent()
  return [
    ...new Set(
      [
        ...evidence.capture.candidates.map((row) => row.target.identity),
        evidence.window.viewer.identity,
      ].flatMap((identity) => (identity.kind === 'learner_profile' ? [identity.profileId] : [])),
    ),
  ].sort()
}
/** Observações privadas completas na janela original. Nunca lê retrato curricular. */
export class CurrentRankingAges {
  #bands: ReadonlyMap<string, AgeBand | null>
  private constructor(
    private readonly evidence: CurrentCohortEvidence,
    bands: ReadonlyMap<string, AgeBand | null>,
  ) {
    this.#bands = bands
  }
  static accept(evidence: CurrentCohortEvidence, frames: readonly ProfileAgeBandsResponse[]) {
    evidence.assertCurrent()
    const ids = cohortProfileIds(evidence),
      rows: ProfileAgeBandsResponse['bands'][number][] = [],
      today = localDateSaoPaulo(new Date(evidence.assertCurrent()))
    for (const raw of frames) {
      const parsed = ProfileAgeBandsResponseSchema.safeParse(raw)
      if (!parsed.success) return evidence.window.fail()
      const frame = parsed.data
      if (frame.today !== today) return evidence.window.fail()
      rows.push(...frame.bands)
    }
    if (rows.length !== ids.length || rows.some((row, i) => row.profileId !== ids[i]))
      return evidence.window.fail()
    const tomorrow = new Date(`${today}T00:00:00Z`)
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
    evidence.window.narrow(saoPauloMidnight(tomorrow.toISOString().slice(0, 10)).toISOString())
    return new CurrentRankingAges(evidence, new Map(rows.map((row) => [row.profileId, row.band])))
  }
  assertFor(evidence: CurrentCohortEvidence) {
    if (this.evidence !== evidence) return evidence.window.fail()
    evidence.assertCurrent()
  }
  bandOf(id: string): AgeBand | null {
    this.evidence.assertCurrent()
    return this.#bands.get(id) ?? null
  }
  get viewerBand(): AgeBand | null {
    const identity = this.evidence.window.viewer.identity
    return identity.kind === 'adult_account' ? ADULT_AGE_BAND : this.bandOf(identity.profileId)
  }
}
export interface CurrentRankingRow {
  userId: string
  xp: number
  position: number
  photoUrl: string | null
  publicProfileEligible?: boolean
  publicProfileEnabled?: boolean
  division: import('./league').LeagueTier | null
}
export interface CurrentMonthlyResult {
  items: CurrentRankingRow[]
  me: CurrentRankingRow | null
  target?: CurrentRankingRow | null
  total: number
  hasMore: boolean
}
export interface CurrentLeagueResult {
  rows: CurrentRankingRow[]
  myPosition: number
}
export interface CurrentLeagueState {
  weekKey: string
  tier: import('./league').LeagueTier
  band: AgeBand | null
}

export class RankingCohortChangedError extends DomainError {
  readonly code = 'RANKING_COHORT_CHANGED'
  constructor() {
    super('Sua faixa mudou. Abra o ranking novamente.')
  }
}

/** Chave privada para combinar dados próprios e posições sem trocar sujeito/geração no meio. */
export function currentRankingSubjectKey(
  identity: LearningStorageIdentity,
  generationCreatedAt: string,
) {
  return sha256Hex(canonicalJson([identity, generationCreatedAt]))
}
