import type { InstitutionalLearnerStorageIdentity } from '@sistemazero/core/learning-identity'
import {
  type InstitutionalProfileAdmissionCommand,
  InstitutionalProfileAdmissionCommandSchema,
  institutionalProfileAdmissionRequestHash,
} from '@sistemazero/core/profile-admission/institutional-admission'
import { LearningIdentityUnavailableError } from '../learning/learning-identity.errors'

/** Os domínios que a admissão do perfil escolar prepara, os mesmos da admissão do crachá. */
export const INSTITUTIONAL_ADMISSION_DOMAINS = [
  'learning',
  'curriculum',
  'gamification',
  'creations',
  'persona',
] as const

/**
 * Prova privada da admissão do perfil que a família assumiu da escola (C3). Nasce só do pedido do
 * worker de admissão do Auth (credencial dedicada) e vale até 2 s. O sujeito é o perfil com a origem
 * institucional original e conta criadora nula: a dona de agora nunca entra nos fatos. Só prepara os
 * cinco domínios da admissão; não concede vaga, licença nem sessão.
 */
export class InstitutionalFamilyAdmissionContext {
  #command: InstitutionalProfileAdmissionCommand
  #clock: () => Date
  #started: number
  #last: number
  #deadline: number
  #closed = false
  #frame: string
  private constructor(command: InstitutionalProfileAdmissionCommand, clock: () => Date) {
    this.#command = command
    this.#clock = clock
    this.#started = clock().getTime()
    this.#last = this.#started
    this.#deadline = this.#started + 2000
    this.#frame = institutionalProfileAdmissionRequestHash(command)
    this.assertCurrent()
  }
  static capture(input: unknown, clock: () => Date) {
    return new InstitutionalFamilyAdmissionContext(
      InstitutionalProfileAdmissionCommandSchema.parse(input),
      clock,
    )
  }
  assertCurrent() {
    const now = this.#clock().getTime()
    if (
      this.#closed ||
      !Number.isFinite(this.#started) ||
      !Number.isFinite(now) ||
      now < this.#last ||
      now >= this.#deadline
    ) {
      this.#closed = true
      throw new LearningIdentityUnavailableError()
    }
    this.#last = now
    return now
  }
  get command() {
    return this.#command
  }
  get identity(): InstitutionalLearnerStorageIdentity {
    return Object.freeze({
      kind: 'learner_profile' as const,
      profileId: this.#command.profileId,
      creatorAccountSnapshotId: null,
      provenance: Object.freeze({
        kind: 'institution' as const,
        institutionId: this.#command.institutionId,
        registrationId: this.#command.registrationId,
      }),
    })
  }
  get authCreatedAtUTC6() {
    return this.#command.authProfileCreatedAtUTC6
  }
  get sourceFrameSha256() {
    return this.#frame
  }
  /** A finalidade S2S do Auth que já existe no CHECK dos recibos (`learner_materialization_v2`). */
  get originSourceKind() {
    this.assertCurrent()
    return 'learner_materialization_v2' as const
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#deadline).toISOString()
  }
}
