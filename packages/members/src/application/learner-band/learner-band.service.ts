import {
  ADULT_LEARNER_AGE_BAND,
  type LearnerAgeBandView,
  PROFILE_AGE_BANDS_MAX,
  UNKNOWN_LEARNER_AGE_BAND,
} from '@sistemazero/core/age-bands'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import { saoPauloDayKey } from '@sistemazero/core/time'
import {
  type LearnerBandSnapshot,
  learnerBandView,
  nextLearnerBandSnapshot,
} from '../../domain/learner-band/learner-band-snapshot'
import type { LearnerBandSnapshotRepository } from '../../domain/ports/learner-band-snapshot-repository.port'
import type {
  ProfileAgeBandSource,
  ProfileClassBandSource,
} from '../../domain/ports/learner-band-sources.port'

/** O lote das duas fontes (o teto dos dois contratos). */
const BATCH = PROFILE_AGE_BANDS_MAX

function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = []
  for (let index = 0; index < items.length; index += size)
    out.push(items.slice(index, index + size))
  return out
}

/**
 * Trilhas por faixa (T4): a faixa efetiva de quem aprende.
 * - Adulto: Realizador, sem consulta.
 * - Criança: o Auth (a faixa pela idade) e o serviço das escolas (a turma vigente e o piso), em lotes
 *   de até 100, compostos pela regra do core e guardados como retrato. Se qualquer fonte falha, vale o
 *   retrato guardado (`stale`), e nada é gravado: uma fonte sozinha daria a faixa errada (a da idade
 *   no lugar da turma, por exemplo). Sem retrato, nenhuma faixa (a criança vê só os itens livres).
 */
export class LearnerBandService {
  constructor(
    private readonly deps: {
      snapshots: LearnerBandSnapshotRepository
      ages: ProfileAgeBandSource
      classes: ProfileClassBandSource
      logger: Pick<Logger, 'warn'>
      clock?: () => Date
    },
  ) {}

  private today(): string {
    return saoPauloDayKey((this.deps.clock ?? (() => new Date()))())
  }

  /** A faixa de cada perfil pedido (lido agora, ou o retrato guardado quando as fontes falham). */
  async ofProfiles(profileIds: readonly string[]): Promise<Map<string, LearnerAgeBandView>> {
    const ids = [...new Set(profileIds.map((id) => id.toLowerCase()))]
    const views = new Map<string, LearnerAgeBandView>()
    for (const batch of chunks(ids, BATCH)) {
      const [ages, classes, stored] = await Promise.all([
        this.deps.ages.read(batch),
        this.deps.classes.read(batch),
        this.deps.snapshots.find(batch),
      ])
      const previous = new Map(stored.map((snapshot) => [snapshot.profileId, snapshot]))
      if (!ages || !classes) {
        this.deps.logger.warn('members.learner_band.sources_unavailable', {
          profiles: batch.length,
          auth: Boolean(ages),
          institutions: Boolean(classes),
        })
        for (const id of batch) {
          const snapshot = previous.get(id)
          views.set(id, snapshot ? learnerBandView(snapshot, true) : UNKNOWN_LEARNER_AGE_BAND)
        }
        continue
      }
      const today = this.today()
      const ageBy = new Map(ages.bands.map((fact) => [fact.profileId, fact.band]))
      const classBy = new Map(classes.bands.map((fact) => [fact.profileId, fact]))
      const next: LearnerBandSnapshot[] = batch.map((id) =>
        nextLearnerBandSnapshot(
          id,
          previous.get(id) ?? null,
          {
            ageBand: ageBy.get(id) ?? null,
            activeClass: classBy.get(id)?.activeClass ?? null,
            lastEndedClassBand: classBy.get(id)?.lastEndedClassBand ?? null,
          },
          today,
        ),
      )
      await this.deps.snapshots.save(next)
      for (const snapshot of next) views.set(snapshot.profileId, learnerBandView(snapshot, false))
    }
    return views
  }

  /** A faixa de quem está na sessão (a identidade do armazenamento da aprendizagem). */
  async ofLearner(identity: LearningStorageIdentity): Promise<LearnerAgeBandView> {
    if (identity.kind === 'adult_account') return ADULT_LEARNER_AGE_BAND
    return (
      (await this.ofProfiles([identity.profileId])).get(identity.profileId) ??
      UNKNOWN_LEARNER_AGE_BAND
    )
  }

  /**
   * A varredura do dia: relê os retratos de antes de hoje (até `limit`), para o ranking, a liga e o
   * presente de faixa nova verem a faixa certa mesmo de quem não abriu o app. Devolve quantos foram
   * relidos com as fontes de pé.
   */
  async refreshStale(limit: number): Promise<number> {
    const ids = await this.deps.snapshots.staleProfileIds(this.today(), limit)
    if (ids.length === 0) return 0
    const views = await this.ofProfiles(ids)
    return [...views.values()].filter((view) => !view.stale).length
  }
}
