import { Sha256Schema } from '@sistemazero/core/contracts'
import { isTeamRole } from '@sistemazero/core/identity'
import {
  AccountSessionLearningStorageContextSchema,
  LearningOwnReadReceiptSchema,
  learningPresentationAudience,
  SchoolLearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import {
  type CurrentLearningActorContext,
  currentLearningStorageContext,
} from '@sistemazero/core/learning-identity/current-actor'
import { z } from 'zod'
import { currentActorFamilyDependency } from '../access-rights/current-actor-family-dependency'
import { LearningIdentityUnavailableError } from '../learning/learning-identity.errors'
import { SchoolLearningContext } from '../learning/school-learning-context'
import type { CapturedLearningStorage } from '../ports/learning-storage-provider.port'

type CreationContextSource = CurrentLearningActorContext | SchoolLearningContext
type CreationAuthorityState = {
  deadline: number
  last: number
  closed: boolean
  restrictions: (() => number)[]
}

function assertCreationAuthority(
  source: CreationContextSource,
  clock: () => Date,
  state: CreationAuthorityState,
) {
  try {
    for (const guard of state.restrictions) guard()
    source.assertCurrent()
    const now = clock().getTime()
    state.deadline = Math.min(state.deadline, Date.parse(source.validUntil))
    if (state.closed || !Number.isFinite(now) || now < state.last || now >= state.deadline)
      throw new LearningIdentityUnavailableError()
    state.last = now
    for (const guard of state.restrictions) guard()
    return now
  } catch (error) {
    state.closed = true
    throw error
  }
}

/** Contexto privado nominal. O corpo HTTP não consegue reconstruir uma fonte Auth capturada. */
export class LearningCreationContext {
  #source: CreationContextSource
  #clock: () => Date
  #authority: CreationAuthorityState
  #priorAdmission = false
  #canonicalSource = false
  /** Snapshot of the ancestor lease. Later resource guards must never become its dependencies. */
  captureAccountSession(): CapturedLearningStorage {
    this.assertCurrent()
    const source = this.#source,
      context = this.accountSessionStorage
    if (source instanceof SchoolLearningContext) throw new LearningIdentityUnavailableError()
    const clock = this.#clock,
      state: CreationAuthorityState = {
        ...this.#authority,
        restrictions: [...this.#authority.restrictions],
      },
      assertCurrent = () => assertCreationAuthority(source, clock, state)
    return {
      context,
      currentActor: source,
      assertCurrent,
      remainingMs: () => {
        const at = assertCurrent()
        return Math.min(source.remainingMs, Math.max(1, Math.floor(state.deadline - at)))
      },
    }
  }
  private constructor(source: CreationContextSource, clock: () => Date) {
    this.#source = source
    this.#clock = clock
    this.#authority = {
      last: source.assertCurrent(),
      deadline: Date.parse(source.validUntil),
      closed: false,
      restrictions: [],
    }
    z.iso.datetime({ precision: 6 }).parse(source.generationCreatedAt)
    Sha256Schema.parse(source.frameHash)
    this.assertCurrent()
  }
  static capture(source: CurrentLearningActorContext, clock: () => Date) {
    if (source instanceof SchoolLearningContext) throw new LearningIdentityUnavailableError()
    return new LearningCreationContext(source, clock)
  }
  static captureSchool(source: SchoolLearningContext, clock: () => Date) {
    if (!(source instanceof SchoolLearningContext)) throw new LearningIdentityUnavailableError()
    return new LearningCreationContext(source, clock)
  }
  assertCurrent() {
    return assertCreationAuthority(this.#source, this.#clock, this.#authority)
  }
  /** Só reduz a janela pelo prazo comercial real; jamais cria/renova autoridade. */
  restrictUntil(validUntil: string) {
    const end = Date.parse(z.iso.datetime().parse(validUntil))
    this.#authority.deadline = Math.min(this.#authority.deadline, end)
    this.assertCurrent()
  }
  /** Só estreita: não concede licença, reserva ou identidade de aula a um contexto FREE. */
  restrictBy(authority: { readonly validUntil: string; assertCurrent(): number }) {
    try {
      const deadline = Date.parse(z.iso.datetime().parse(authority.validUntil)),
        guard = authority.assertCurrent.bind(authority)
      this.#authority.deadline = Math.min(this.#authority.deadline, deadline)
      this.#authority.restrictions.push(guard)
      this.assertCurrent()
    } catch (error) {
      this.#authority.closed = true
      throw error
    }
  }
  /**
   * Revisão do C3b: este contexto nunca admite. O caminho de casa do perfil assumido da escola só
   * grava sobre a admissão que já existe (registro canônico vivo, âncora e recibo das criações):
   * o SQL confere de novo dentro da transação do gravador e nunca cria a âncora. Só estreita; não
   * há como desligar.
   */
  requirePriorAdmission() {
    this.assertCurrent()
    this.#priorAdmission = true
  }
  get requiresPriorAdmission() {
    return this.#priorAdmission
  }
  /**
   * Virada, lote V5: este contexto veio de um transporte canônico de um sujeito da família ou
   * adulto. Os gravadores e leitores canônicos da aula só o atendem com a fonte global em
   * `canonical` (`assertCanonicalCreationSource`): `legacy` pede para reabrir pelo V1 (409) e
   * `frozen` é a pausa (503). Sem a marca, as regras de sempre (o crachá, a casa da escola). Só
   * estreita; não há como desligar.
   */
  requireCanonicalSource() {
    this.assertCurrent()
    this.#canonicalSource = true
  }
  get requiresCanonicalSource() {
    return this.#canonicalSource
  }
  /** Opaque operational correlation; it grants no authority and never leaves private storage. */
  get authenticatedSessionId() {
    this.assertCurrent()
    if (this.#source instanceof SchoolLearningContext) return this.#source.school.sessionId
    const actor = this.#source.actor
    return actor.kind === 'learner_profile' ? actor.actor.sessionId : actor.sessionId
  }
  get identity() {
    return this.#source.identity
  }
  get adultSelfAccountId() {
    this.assertCurrent()
    if (this.#source instanceof SchoolLearningContext) return null
    return this.#source.kind === 'learner_profile'
      ? (this.#source.adultSelf?.accountId ?? null)
      : this.#source.authorizerAccountId
  }
  get presentationAudience() {
    this.assertCurrent()
    return learningPresentationAudience(this.storage)
  }
  /** A historical profile namespace does not turn its regular owner into a child. */
  get usesParentalControls() {
    this.assertCurrent()
    return this.identity.kind === 'learner_profile' && this.adultSelfAccountId === null
  }
  get authCreatedAtUTC6() {
    return this.#source.generationCreatedAt
  }
  get sourceFrameSha256() {
    return this.#source.frameHash
  }
  /** A finalidade nominal original acompanha a prova. */
  get originSourceKind() {
    this.assertCurrent()
    if (this.#source instanceof SchoolLearningContext) return 'school_learning_scope_v1' as const
    return 'current_learning_actor' as const
  }
  get financialOrigin() {
    if (this.#source instanceof SchoolLearningContext)
      return Object.freeze({
        state: 'known' as const,
        accountId: null,
        familyId: null,
        allocationRequired: true as const,
      })
    return this.#source.financialOrigin
  }
  /** Optional financial facts captured with this regular identity and its original clock. */
  get familyMembership() {
    this.assertCurrent()
    const source = this.#source
    if (
      source instanceof SchoolLearningContext ||
      source.kind === 'learner_profile' ||
      !source.familyMembership
    )
      return undefined
    return {
      facts: source.familyMembership,
      window: { checkedAt: source.checkedAt, validUntil: this.validUntil },
    }
  }
  /** Study facts and the original actor clock; no RPC or new lease inside a native transaction. */
  get familyDependency() {
    this.assertCurrent()
    const source = this.#source
    return source instanceof SchoolLearningContext
      ? undefined
      : currentActorFamilyDependency(source, this)
  }
  get requiresProfileAllocation() {
    const origin = this.financialOrigin
    return (
      this.#source.identity.kind === 'learner_profile' &&
      'allocationRequired' in origin &&
      origin.allocationRequired === true
    )
  }
  get currentRole() {
    if (this.#source instanceof SchoolLearningContext) return 'aluno' as const
    return this.#source.currentRole
  }
  get commercialExempt() {
    this.assertCurrent()
    if (this.#source instanceof SchoolLearningContext) return false
    return this.#source.kind === 'learner_profile'
      ? this.#source.teamAccess !== undefined
      : isTeamRole(this.#source.currentRole)
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#authority.deadline).toISOString()
  }
  get storage() {
    this.assertCurrent()
    if (this.#source instanceof SchoolLearningContext) {
      return SchoolLearningStorageContextSchema.parse({
        ...this.#source.storage,
        executionWindow: {
          checkedAt: this.#source.checkedAt,
          validUntil: new Date(this.#authority.deadline).toISOString(),
        },
      })
    }
    return AccountSessionLearningStorageContextSchema.parse({
      ...currentLearningStorageContext(this.#source),
      executionWindow: {
        checkedAt: this.#source.checkedAt,
        validUntil: new Date(this.#authority.deadline).toISOString(),
      },
    })
  }
  /** Only account-authenticated entry points may use the regular course authorizer. */
  get accountSessionStorage() {
    this.assertCurrent()
    if (this.#source instanceof SchoolLearningContext) throw new LearningIdentityUnavailableError()
    return AccountSessionLearningStorageContextSchema.parse(this.storage)
  }

  /** Private cross-service correlation only; the original source still guards every SQL effect. */
  regularOwnReadReceipt() {
    this.assertCurrent()
    const source = this.#source
    if (source instanceof SchoolLearningContext || source.actor.kind === 'learner_profile')
      throw new LearningIdentityUnavailableError()
    const actor = source.actor
    return LearningOwnReadReceiptSchema.parse({
      authority: {
        actor: { userId: actor.accountId, sessionId: actor.sessionId },
        subject:
          actor.kind === 'adult_account'
            ? { kind: 'adult_account', accountId: actor.accountId }
            : { kind: 'learner_profile', profileId: actor.profileId },
        sessionKind: actor.kind === 'adult_account' ? 'regular' : 'regular_profile',
        jwtExpiresAt: actor.sessionExpiresAt,
      },
      checkedAt: source.checkedAt,
      validUntil: this.validUntil,
    })
  }
}
