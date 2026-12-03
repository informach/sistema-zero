import { Sha256Schema } from '@sistemazero/core/contracts'
import { LearningStorageContextSchema } from '@sistemazero/core/learning-identity'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import { z } from 'zod'
import { LearningIdentityUnavailableError } from '../learning/learning-identity.errors'

/** Contexto privado nominal. O corpo HTTP não consegue reconstruir uma fonte Auth capturada. */
export class LearningCreationContext {
  #source: CurrentLearningActorContext
  #clock: () => Date
  #deadline: number
  #last: number
  #closed = false
  private constructor(source: CurrentLearningActorContext, clock: () => Date) {
    this.#source = source
    this.#clock = clock
    this.#last = source.assertCurrent()
    this.#deadline = Date.parse(source.validUntil)
    z.iso.datetime({ precision: 6 }).parse(source.generationCreatedAt)
    Sha256Schema.parse(source.frameHash)
    this.assertCurrent()
  }
  static capture(source: CurrentLearningActorContext, clock: () => Date) {
    return new LearningCreationContext(source, clock)
  }
  assertCurrent() {
    try {
      this.#source.assertCurrent()
      const now = this.#clock().getTime()
      this.#deadline = Math.min(this.#deadline, Date.parse(this.#source.validUntil))
      if (this.#closed || !Number.isFinite(now) || now < this.#last || now >= this.#deadline)
        throw new LearningIdentityUnavailableError()
      this.#last = now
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
  get identity() {
    return this.#source.identity
  }
  get authCreatedAtUTC6() {
    return this.#source.generationCreatedAt
  }
  get sourceFrameSha256() {
    return this.#source.frameHash
  }
  get financialOrigin() {
    return this.#source.financialOrigin
  }
  get currentRole() {
    return this.#source.currentRole
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#deadline).toISOString()
  }
  get storage() {
    this.assertCurrent()
    const frame = this.#source.frames,
      executionWindow = {
        checkedAt: this.#source.checkedAt,
        validUntil: new Date(this.#deadline).toISOString(),
      }
    if (this.#source.kind === 'learner_profile') {
      if (frame.kind !== 'learner_profile') throw new LearningIdentityUnavailableError()
      return LearningStorageContextSchema.parse({
        kind: 'learner_profile',
        scope: frame.study,
        executionWindow,
      })
    }
    if (frame.kind !== 'adult_account') throw new LearningIdentityUnavailableError()
    return LearningStorageContextSchema.parse({
      kind: 'adult_account',
      accountId: this.#source.identity.accountId,
      executionWindow,
    })
  }
}
