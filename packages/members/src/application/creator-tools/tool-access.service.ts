import { ADULT_AGE_BAND, AGE_BANDS, AgeBandSchema } from '@sistemazero/core/age-bands'
import {
  bandTools,
  CREATOR_CAPABILITIES,
  type CreatorCapability,
  CreatorToolPolicyUpdateSchema,
  type LearnerToolsView,
  learnerToolsView,
} from '@sistemazero/core/creator-tools'
import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import {
  BandAuthoringError,
  bandAuthoringInvalid,
  bandAuthoringNotFound,
} from '../../domain/band-authoring/band-authoring'
import type {
  LearnerToolsRepository,
  ToolPolicyRepository,
} from '../../domain/creator-tools/tool-access'
import {
  type LearnerBandReading,
  UNKNOWN_LEARNER_BAND_READING,
} from '../../domain/learner-band/learner-band-snapshot'
import type { LearnerBandService } from '../learner-band/learner-band.service'

const ToolPolicyInputSchema = CreatorToolPolicyUpdateSchema
const STAFF_TOOLS: LearnerToolsView = Object.freeze({
  band: ADULT_AGE_BAND,
  capabilities: CREATOR_CAPABILITIES,
  upcoming: [],
  catalog: 'all',
})

/**
 * Trilhas por faixa (T8): as ferramentas de cada pessoa. Criança: a política da faixa efetiva (o
 * Zappy só se a faixa da IDADE o libera) ∪ o que a faixa da idade já liberou ∪ o que a Jornada
 * concedeu (`learnerToolsView` do core). Fica guardado só o que a faixa da IDADE libera, qualquer que
 * seja a faixa que vale (decisão de 07/12/2026, proteção do menor): o que só a turma liberou vale
 * enquanto a turma vale. Adulto (lote FA): a política do Realizador ∪ o que a Jornada adulta tinha
 * dado à conta (`adult_journey_grants`, nunca retirado). Substitui a Jornada como fonte das
 * capacidades.
 */
export class ToolAccessService {
  constructor(
    private readonly deps: {
      policy: ToolPolicyRepository
      learners: LearnerToolsRepository
      bands: Pick<LearnerBandService, 'readings'>
      logger: Pick<Logger, 'warn'>
    },
  ) {}

  async ofProfile(profileId: string, signal?: AbortSignal): Promise<LearnerToolsView> {
    const id = profileId.toLowerCase()
    const readings = await this.deps.bands.readings([id], { signal })
    return this.ofProfileInBand(id, readings.get(id) ?? UNKNOWN_LEARNER_BAND_READING)
  }

  /**
   * As ferramentas da criança com a faixa já lida (o `/gamification/me` lê a faixa uma vez só para
   * as duas respostas, sem a faixa e as ferramentas divergirem). O que a faixa da IDADE libera fica
   * guardado (melhor esforço: a ferramenta vale agora pela faixa mesmo se a gravação falhar); o que
   * veio só da turma, não. Sem a faixa da idade, nada é guardado.
   */
  async ofProfileInBand(profileId: string, reading: LearnerBandReading): Promise<LearnerToolsView> {
    const id = profileId.toLowerCase()
    const [policy, retained, legacyJourney] = await Promise.all([
      this.deps.policy.policy(),
      this.deps.learners.retained(id, reading.ageBand),
      this.deps.learners.legacyJourney(id),
    ])
    const view = learnerToolsView({
      band: reading.view.band,
      ageBand: reading.ageBand,
      policy,
      retained,
      legacyJourney,
    })
    const retainedBand = reading.ageBand
    if (retainedBand !== null) {
      const fresh = bandTools(policy, retainedBand).filter(
        (capability) => !retained.includes(capability),
      )
      await this.deps.learners.retain(id, retainedBand, fresh).catch((error: unknown) =>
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
    return learnerToolsView({
      band: ADULT_AGE_BAND,
      ageBand: ADULT_AGE_BAND,
      policy,
      retained: [],
      legacyJourney: granted,
    })
  }

  /**
   * A equipe vê tudo: todas as capacidades, sem passar pela política editável (mudar o Realizador
   * restringe os adultos, nunca a pré-visualização da equipe).
   */
  ofStaff(): LearnerToolsView {
    return STAFF_TOOLS
  }

  /** A sessão de estudo respeita Realizador ou a faixa do perfil, inclusive na equipe. */
  forSession(
    identity: LearningStorageIdentity,
    reading: LearnerBandReading,
    _staff: boolean,
  ): Promise<LearnerToolsView> {
    return identity.kind === 'adult_account'
      ? this.ofAdult(identity.accountId)
      : this.ofProfileInBand(identity.profileId, reading)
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

  async policies() {
    const entries = await this.deps.policy.entries()
    const policy = new Map(entries.map((entry) => [entry.band, entry.capabilities]))
    return AGE_BANDS.map((band) => ({
      band,
      capabilities: bandTools(policy, band),
      revision: entries.find((entry) => entry.band === band)?.revision ?? null,
    }))
  }

  async policyHistory(rawBand: string) {
    const band = AgeBandSchema.safeParse(rawBand)
    if (!band.success) throw bandAuthoringNotFound('Não encontramos esta faixa.')
    return this.deps.policy.history(band.data)
  }

  async updatePolicy(actor: { userId: string }, rawBand: string, input: unknown) {
    const band = AgeBandSchema.safeParse(rawBand)
    if (!band.success) throw bandAuthoringNotFound('Não encontramos esta faixa.')
    const parsed = ToolPolicyInputSchema.safeParse(input)
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      throw issue?.code === 'custom'
        ? bandAuthoringInvalid(issue.message)
        : new BandAuthoringError('BAND_AUTHORING_INVALID', 'Confira as ferramentas da faixa.')
    }
    const saved = await this.deps.policy.save(
      band.data,
      parsed.data.capabilities,
      actor.userId,
      parsed.data.expectedRevision,
    )
    return { band: band.data, ...saved }
  }
}
