import { ADULT_AGE_BAND, AGE_BANDS, type AgeBand, AgeBandSchema } from '@sistemazero/core/age-bands'
import {
  bandTools,
  CREATOR_CAPABILITIES,
  type CreatorCapability,
  CreatorCapabilitySetSchema,
  type LearnerToolsView,
  learnerToolsView,
} from '@sistemazero/core/creator-tools'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import { z } from 'zod'
import {
  BandAuthoringError,
  bandAuthoringInvalid,
  bandAuthoringNotFound,
} from '../../domain/band-authoring/band-authoring'
import type {
  LearnerToolsRepository,
  ToolPolicyRepository,
} from '../../domain/creator-tools/tool-access'
import type { LearnerBandService } from '../learner-band/learner-band.service'

const ToolPolicyInputSchema = z.strictObject({ capabilities: CreatorCapabilitySetSchema })
const STAFF_TOOLS: LearnerToolsView = Object.freeze({
  band: ADULT_AGE_BAND,
  capabilities: CREATOR_CAPABILITIES,
  upcoming: [],
  catalog: 'all',
})

/**
 * Trilhas por faixa (T8): as ferramentas de cada pessoa. Criança: a política da faixa efetiva ∪ o que
 * alguma faixa já liberou ∪ o que a Jornada concedeu (`learnerToolsView` do core); o que a faixa de
 * agora libera fica guardado. Adulto (lote FA): a política do Realizador ∪ o que a Jornada adulta
 * tinha dado à conta (`adult_journey_grants`, nunca retirado). Substitui a Jornada como fonte das
 * capacidades.
 */
export class ToolAccessService {
  constructor(
    private readonly deps: {
      policy: ToolPolicyRepository
      learners: LearnerToolsRepository
      bands: Pick<LearnerBandService, 'ofProfiles'>
      logger: Pick<Logger, 'warn'>
    },
  ) {}

  async ofProfile(profileId: string, signal?: AbortSignal): Promise<LearnerToolsView> {
    const id = profileId.toLowerCase()
    const bands = await this.deps.bands.ofProfiles([id], { signal })
    return this.ofProfileInBand(id, bands.get(id)?.band ?? null)
  }

  /**
   * As ferramentas da criança com a faixa já lida (o `/gamification/me` lê a faixa uma vez só para
   * as duas respostas, sem a faixa e as ferramentas divergirem). O que a faixa de agora libera fica
   * guardado (melhor esforço: a ferramenta vale agora pela faixa mesmo se a gravação falhar).
   */
  async ofProfileInBand(profileId: string, band: AgeBand | null): Promise<LearnerToolsView> {
    const id = profileId.toLowerCase()
    const [policy, retained, legacyJourney] = await Promise.all([
      this.deps.policy.policy(),
      this.deps.learners.retained(id),
      this.deps.learners.legacyJourney(id),
    ])
    const view = learnerToolsView({ band, policy, retained, legacyJourney })
    if (band !== null) {
      const fresh = bandTools(policy, band).filter((capability) => !retained.includes(capability))
      await this.deps.learners.retain(id, band, fresh).catch((error: unknown) =>
        this.deps.logger.warn('members.tools.retain_failed', {
          error: error instanceof Error ? error.name : 'unknown',
        }),
      )
    }
    return view
  }

  async ofAdult(userId: string): Promise<LearnerToolsView> {
    const [policy, granted] = await Promise.all([
      this.deps.policy.policy(),
      this.deps.learners.adultGranted(userId.toLowerCase()),
    ])
    return learnerToolsView({ band: ADULT_AGE_BAND, policy, retained: [], legacyJourney: granted })
  }

  /**
   * A equipe vê tudo: todas as capacidades, sem passar pela política editável (mudar o Realizador
   * restringe os adultos, nunca a pré-visualização da equipe).
   */
  ofStaff(): LearnerToolsView {
    return STAFF_TOOLS
  }

  /** Quem está na sessão: a equipe (tudo), o adulto (Realizador) ou a criança na faixa já lida. */
  forSession(
    identity: LearningStorageIdentity,
    band: AgeBand | null,
    staff: boolean,
  ): Promise<LearnerToolsView> {
    if (staff) return Promise.resolve(this.ofStaff())
    return identity.kind === 'adult_account'
      ? this.ofAdult(identity.accountId)
      : this.ofProfileInBand(identity.profileId, band)
  }

  /** As capacidades de agora de quem aprende (para as conferências do servidor). */
  async capabilitiesOf(
    learner:
      | { kind: 'kids'; profileId: string }
      | { kind: 'adult'; userId: string }
      | { kind: 'staff' },
  ): Promise<readonly CreatorCapability[]> {
    if (learner.kind === 'staff') return this.ofStaff().capabilities
    return (
      learner.kind === 'adult'
        ? await this.ofAdult(learner.userId)
        : await this.ofProfile(learner.profileId)
    ).capabilities
  }

  // ── Autoria (Faixas › Recursos das ferramentas) ─────────────────────────────────────────────

  async policies(): Promise<{ band: AgeBand; capabilities: readonly CreatorCapability[] }[]> {
    const policy = await this.deps.policy.policy()
    return AGE_BANDS.map((band) => ({ band, capabilities: bandTools(policy, band) }))
  }

  async updatePolicy(
    actor: { userId: string },
    rawBand: string,
    input: unknown,
  ): Promise<{ band: AgeBand; capabilities: readonly CreatorCapability[] }> {
    const band = AgeBandSchema.safeParse(rawBand)
    if (!band.success) throw bandAuthoringNotFound('Não encontramos esta faixa.')
    const parsed = ToolPolicyInputSchema.safeParse(input)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      throw issue?.code === 'custom'
        ? bandAuthoringInvalid(issue.message)
        : new BandAuthoringError('BAND_AUTHORING_INVALID', 'Confira as ferramentas da faixa.')
    }
    await this.deps.policy.save(band.data, parsed.data.capabilities, actor.userId)
    return { band: band.data, capabilities: bandTools(await this.deps.policy.policy(), band.data) }
  }
}
