import { type AccessDecision, AccessDecisionSchema } from '@sistemazero/core/access-rights'
import { type AuthorityWindowClock, createAuthorityWindow } from '@sistemazero/core/contracts'
import { ForbiddenError } from '@sistemazero/core/http'
import type { AccountSessionLearningStorageContext } from '@sistemazero/core/learning-identity'
import { LearningIdentityUnavailableError } from '../learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../learning/learning-storage-window'
import type { LearningStorageProvider } from '../ports/learning-storage-provider.port'

/**
 * A sessão de estudo da conta (ator, família atestada e versão). O crachá da escola é outro
 * principal, sem ator de conta nem família, e não entra nas atividades da biblioteca.
 */
type ChildContext = Extract<AccountSessionLearningStorageContext, { kind: 'learner_profile' }>

/** One Study identity and one original session deadline across explicit evaluation phases. */
export class CurrentActivityLearner {
  readonly #current: ReturnType<typeof captureLearningStorageWindow>
  readonly #session: () => number
  readonly #sessionDeadline: number
  readonly #resolve: () => Promise<AccountSessionLearningStorageContext>
  readonly #clock: () => Date
  #deadline: number
  readonly #context: ChildContext

  private constructor(
    context: ChildContext,
    resolve: () => Promise<AccountSessionLearningStorageContext>,
    clock: () => Date,
    session: () => number,
    sessionDeadline: number,
    started: number,
    originalWindow: AuthorityWindowClock,
  ) {
    const current = captureLearningStorageWindow(context, clock, originalWindow)
    this.#current = current
    this.#resolve = resolve
    this.#clock = clock
    this.#session = session
    this.#sessionDeadline = sessionDeadline
    this.#deadline = Math.min(current.deadline, started + 2000, sessionDeadline)
    if (current.context.kind !== 'learner_profile') throw new LearningIdentityUnavailableError()
    this.#context = current.context
    this.assertCurrent()
  }

  static async capture(
    provider: LearningStorageProvider,
    userId: string,
    sessionExpiresAt: string | undefined,
    clock: () => Date,
  ): Promise<CurrentActivityLearner> {
    const originalWindow = createAuthorityWindow({
      clock,
      unavailable: () => new LearningIdentityUnavailableError(),
    })
    const resolve = provider.resolve.bind(provider)
    let last = clock().getTime(),
      closed = false
    const expires = sessionExpiresAt ? Date.parse(sessionExpiresAt) : NaN
    const session = () => {
      const now = clock().getTime()
      if (
        closed ||
        !Number.isFinite(now) ||
        !Number.isFinite(expires) ||
        now < last ||
        now >= expires
      ) {
        closed = true
        throw new LearningIdentityUnavailableError()
      }
      last = now
      return now
    }
    const started = session()
    const context = await resolve()
    session()
    if (context.kind !== 'learner_profile')
      throw new ForbiddenError('A atividade é feita pela criança, na sessão de estudo.')
    if (context.scope.identity.profileId !== userId) throw new LearningIdentityUnavailableError()
    return new CurrentActivityLearner(
      context,
      resolve,
      clock,
      session,
      expires,
      started,
      originalWindow,
    )
  }

  get context(): ChildContext {
    return structuredClone(this.#context)
  }
  get validUntil() {
    this.assertCurrent()
    return new Date(this.#deadline).toISOString()
  }

  get authorityWindow() {
    this.assertCurrent()
    this.#current.authorityWindow.narrow(new Date(this.#deadline))
    return this.#current.authorityWindow
  }

  get profileId() {
    return this.#context.scope.identity.profileId
  }
  get accountId() {
    return this.#context.scope.identity.creatorAccountSnapshotId
  }
  get familyId() {
    return this.#context.scope.verifiedActor.familyId
  }
  get actor() {
    return structuredClone(this.#context.scope.actor)
  }

  assertCurrent = () => {
    const now = this.#session()
    this.#current.assertCurrent()
    if (now >= this.#deadline) throw new LearningIdentityUnavailableError()
    return now
  }

  /** Access may only shorten this phase, never replace its original Study proof. */
  admit(decision: Extract<AccessDecision, { status: 'allowed' }>) {
    this.assertCurrent()
    const parsed = AccessDecisionSchema.parse(decision)
    if (
      parsed.status !== 'allowed' ||
      parsed.authorizationVersion !== this.#context.scope.authorizationVersion
    )
      throw new LearningIdentityUnavailableError()
    this.#deadline = Math.min(this.#deadline, Date.parse(parsed.validUntil))
    this.assertCurrent()
    return decision
  }

  get storage(): ChildContext {
    this.assertCurrent()
    return {
      ...structuredClone(this.#context),
      executionWindow: {
        checkedAt: this.#current.started.toISOString(),
        validUntil: new Date(this.#deadline).toISOString(),
      },
    }
  }

  /** Explicit second admission after external work; the original JWT and identity remain fixed. */
  async requalifyAfterEvaluation(): Promise<CurrentActivityLearner> {
    const originalWindow = createAuthorityWindow({
      clock: this.#clock,
      unavailable: () => new LearningIdentityUnavailableError(),
    })
    const started = this.#session()
    const context = await this.#resolve()
    this.#session()
    if (
      context.kind !== 'learner_profile' ||
      JSON.stringify({
        identity: context.scope.identity,
        actor: context.scope.actor,
        family: context.scope.verifiedActor.familyId,
        version: context.scope.authorizationVersion,
      }) !==
        JSON.stringify({
          identity: this.#context.scope.identity,
          actor: this.#context.scope.actor,
          family: this.familyId,
          version: this.#context.scope.authorizationVersion,
        })
    )
      throw new LearningIdentityUnavailableError()
    return new CurrentActivityLearner(
      context,
      this.#resolve,
      this.#clock,
      this.#session,
      this.#sessionDeadline,
      started,
      originalWindow,
    )
  }
}
