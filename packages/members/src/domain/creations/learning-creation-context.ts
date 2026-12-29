import { Sha256Schema } from '@sistemazero/core/contracts'
import { isCurrentFamilyCommerceProof } from '@sistemazero/core/family-commerce'
import { isTeamRole } from '@sistemazero/core/identity'
import {
  AccountSessionLearningStorageContextSchema,
  LearningOwnReadReceiptSchema,
  SchoolLearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import { z } from 'zod'
import { LearningIdentityUnavailableError } from '../learning/learning-identity.errors'
import { SchoolLearningContext } from '../learning/school-learning-context'
import type { AdultCommunityScope } from '../ports/family-commerce-authority.port'

/** Contexto privado nominal. O corpo HTTP não consegue reconstruir uma fonte Auth capturada. */
export class LearningCreationContext {
  #source: CurrentLearningActorContext | SchoolLearningContext
  #clock: () => Date
  #deadline: number
  #last: number
  #closed = false
  #restrictions: (() => number)[] = []
  #priorAdmission = false
  #canonicalSource = false
  #adultScope?: AdultCommunityScope
  private constructor(
    source: CurrentLearningActorContext | SchoolLearningContext,
    clock: () => Date,
  ) {
    this.#source = source
    this.#clock = clock
    this.#last = source.assertCurrent()
    this.#deadline = Date.parse(source.validUntil)
    z.iso.datetime({ precision: 6 }).parse(source.generationCreatedAt)
    Sha256Schema.parse(source.frameHash)
    this.assertCurrent()
  }
  static capture(
    source: CurrentLearningActorContext,
    clock: () => Date,
    scope?: AdultCommunityScope,
  ) {
    if (source instanceof SchoolLearningContext) throw new LearningIdentityUnavailableError()
    const context = new LearningCreationContext(source, clock)
    if (scope) {
      const now = new Date(context.assertCurrent())
      if (
        source.kind !== 'adult_account' ||
        scope.op !== 'adult_community_scope' ||
        scope.accountId !== source.identity.accountId ||
        !isCurrentFamilyCommerceProof(scope, now, now)
      )
        throw new LearningIdentityUnavailableError()
      context.restrictUntil(scope.validUntil)
      context.#adultScope = { ...scope, familyIds: [...scope.familyIds] }
    }
    return context
  }
  get adultFamilyIds(): readonly string[] {
    this.assertCurrent()
    return this.#adultScope?.familyIds.slice() ?? []
  }
  static captureSchool(source: SchoolLearningContext, clock: () => Date) {
    if (!(source instanceof SchoolLearningContext)) throw new LearningIdentityUnavailableError()
    return new LearningCreationContext(source, clock)
  }
  assertCurrent() {
    try {
      for (const guard of this.#restrictions) guard()
      this.#source.assertCurrent()
      const now = this.#clock().getTime()
      this.#deadline = Math.min(this.#deadline, Date.parse(this.#source.validUntil))
      if (this.#closed || !Number.isFinite(now) || now < this.#last || now >= this.#deadline)
        throw new LearningIdentityUnavailableError()
      this.#last = now
      for (const guard of this.#restrictions) guard()
      return now
    } catch (error) {
      this.#closed = true
      throw error
    }
  }
  /** Só reduz a janela pelo prazo comercial real; jamais cria/renova autoridade. */
  restrictUntil(validUntil: string) {
    const end = Date.parse(z.iso.datetime().parse(validUntil))
    this.#deadline = Math.min(this.#deadline, end)
    this.assertCurrent()
  }
  /** Só estreita: não concede licença, reserva ou identidade de aula a um contexto FREE. */
  restrictBy(authority: { readonly validUntil: string; assertCurrent(): number }) {
    try {
      const deadline = Date.parse(z.iso.datetime().parse(authority.validUntil)),
        guard = authority.assertCurrent.bind(authority)
      this.#deadline = Math.min(this.#deadline, deadline)
      this.#restrictions.push(guard)
      this.assertCurrent()
    } catch (error) {
      this.#closed = true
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
    return this.#source.kind === 'adult_account'
      ? isTeamRole(this.#source.currentRole)
      : this.#source.teamAccess !== undefined
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#deadline).toISOString()
  }
  get storage() {
    this.assertCurrent()
    if (this.#source instanceof SchoolLearningContext) {
      return SchoolLearningStorageContextSchema.parse({
        ...this.#source.storage,
        executionWindow: {
          checkedAt: this.#source.checkedAt,
          validUntil: new Date(this.#deadline).toISOString(),
        },
      })
    }
    const frame = this.#source.frames,
      executionWindow = {
        checkedAt: this.#source.checkedAt,
        validUntil: new Date(this.#deadline).toISOString(),
      }
    if (this.#source.kind === 'learner_profile') {
      if (frame.kind !== 'learner_profile') throw new LearningIdentityUnavailableError()
      return AccountSessionLearningStorageContextSchema.parse({
        kind: 'learner_profile',
        scope: frame.study,
        executionWindow,
      })
    }
    if (frame.kind !== 'adult_account') throw new LearningIdentityUnavailableError()
    return AccountSessionLearningStorageContextSchema.parse({
      kind: 'adult_account',
      accountId: this.#source.identity.accountId,
      executionWindow,
    })
  }
  /** Only account-authenticated entry points may use the regular course authorizer. */
  get accountSessionStorage() {
    this.assertCurrent()
    if (this.#source instanceof SchoolLearningContext) throw new LearningIdentityUnavailableError()
    return AccountSessionLearningStorageContextSchema.parse(this.storage)
  }

  /** Private cross-service correlation only; the original source still guards every SQL effect. */
  adultOwnReadReceipt() {
    this.assertCurrent()
    const source = this.#source
    if (source instanceof SchoolLearningContext || source.actor.kind !== 'adult_account')
      throw new LearningIdentityUnavailableError()
    const actor = source.actor
    return LearningOwnReadReceiptSchema.parse({
      authority: {
        actor: { userId: actor.accountId, sessionId: actor.sessionId },
        subject: { kind: 'adult_account', accountId: actor.accountId },
        sessionKind: 'regular',
        jwtExpiresAt: actor.sessionExpiresAt,
      },
      checkedAt: source.checkedAt,
      validUntil: this.validUntil,
    })
  }
}
