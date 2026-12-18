import {
  type FreeToolAccessReadReceipt,
  FreeToolAccessReadReceiptSchema,
  type FreeToolAccessRequest,
  FreeToolAccessRequestSchema,
  type FreeToolAccessView,
  FreeToolAccessViewSchema,
} from '@sistemazero/core/creations/free-tool-access'
import { DomainError } from '@sistemazero/core/errors'
import type { CurrentLearningActorContext } from '@sistemazero/core/learning-identity/current-actor'
import { AccessDeniedError } from '../entitlement/entitlement.errors'
import type { FreeToolAccessFacts } from '../ports/free-tool-access-reader.port'
import { LearningCreationContext } from './learning-creation-context'

export class FreeToolAccessUnavailableError extends DomainError {
  readonly code = 'FREE_TOOL_ACCESS_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o acesso à ferramenta agora.')
  }
}

/** Contexto privado nominal; View/recibo HTTP nunca podem ser passados como capacidade SQL. */
export class AuthorizedFreeToolContext {
  #adultScope: FreeToolAccessFacts['adultScope']
  #source: CurrentLearningActorContext
  #request: FreeToolAccessRequest
  #view: FreeToolAccessView
  #hash: string
  #clock: () => Date
  #deadline: number
  #last: number
  #closed = false
  private constructor(
    source: CurrentLearningActorContext,
    request: FreeToolAccessRequest,
    facts: FreeToolAccessFacts,
    clock: () => Date,
    started: number,
  ) {
    this.#source = source
    this.#request = FreeToolAccessRequestSchema.parse(request)
    this.#clock = clock
    this.#last = started
    this.#deadline = Math.min(
      started + 2000,
      Date.parse(source.validUntil),
      Date.parse(request.actor.sessionExpiresAt),
      facts.nextChangeAt === null ? Infinity : Date.parse(facts.nextChangeAt),
    )
    this.#hash = facts.observationHash
    this.#adultScope = facts.adultScope
    if (
      (facts.mode === 'own_library') !==
      ['read_own', 'export_own', 'remove_own', 'confirm_accepted'].includes(
        request.selection.operation,
      )
    )
      throw new FreeToolAccessUnavailableError()
    this.#view = FreeToolAccessViewSchema.parse({
      tool: request.selection.resource.tool,
      catalogAudience: request.selection.catalogAudience,
      canReadOwn: true,
      canExportOwn: true,
      ...(facts.mode === 'own_library'
        ? { mode: 'own_library', canReserve: null, blockedBy: null }
        : {
            mode: 'editor',
            canReserve: facts.licenseOwned && facts.journeyAllowed && !facts.dailyLimitReached,
            blockedBy: !facts.licenseOwned
              ? 'license'
              : !facts.journeyAllowed
                ? 'journey'
                : facts.dailyLimitReached
                  ? 'daily_limit'
                  : null,
          }),
    })
    this.assertCurrent()
  }
  static capture(
    source: CurrentLearningActorContext,
    request: FreeToolAccessRequest,
    facts: FreeToolAccessFacts,
    clock: () => Date,
    started: number,
  ) {
    return new AuthorizedFreeToolContext(source, request, facts, clock, started)
  }
  assertCurrent = () => {
    try {
      this.#source.assertCurrent()
      const now = this.#clock().getTime()
      this.#deadline = Math.min(this.#deadline, Date.parse(this.#source.validUntil))
      if (
        this.#closed ||
        !Number.isFinite(now) ||
        !Number.isFinite(this.#deadline) ||
        now < this.#last ||
        now >= this.#deadline
      )
        throw new FreeToolAccessUnavailableError()
      this.#last = now
      return now
    } catch {
      this.#closed = true
      throw new FreeToolAccessUnavailableError()
    }
  }
  get identity() {
    return this.#source.identity
  }
  get selection() {
    return this.#request.selection
  }
  get view() {
    this.assertCurrent()
    return this.#view
  }
  privateReadReceipt(): FreeToolAccessReadReceipt {
    this.assertCurrent()
    const receipt = FreeToolAccessReadReceiptSchema.parse({
      purpose: 'free_tool_access_read_v1',
      request: this.#request,
      identity: this.identity,
      generationCreatedAt: this.#source.generationCreatedAt,
      observationHash: this.#hash,
      checkedAt: this.#source.checkedAt,
      validUntil: new Date(this.#deadline).toISOString(),
    })
    this.assertCurrent()
    return receipt
  }
  creationContext(operation: Exclude<FreeToolAccessRequest['selection']['operation'], 'inspect'>) {
    this.assertCurrent()
    if (
      this.selection.operation !== operation ||
      (operation === 'reserve' && (this.#view.mode !== 'editor' || !this.#view.canReserve))
    )
      throw new AccessDeniedError('A consulta não autoriza esta operação da ferramenta.')
    const context = LearningCreationContext.capture(this.#source, this.#clock, this.#adultScope)
    context.restrictUntil(new Date(this.#deadline).toISOString())
    return context
  }
}

/**
 * Virada, lote V8: o contexto das ferramentas livres no armazenamento canônico (NativeFree e o grafo
 * canônico do Pinta, que só respondem com a fonte em `canonical`). O perfil de origem da escola
 * (conta criadora nula) guarda ali como qualquer perfil, mas este caminho nunca o admite, como a casa
 * do C3b: sem a âncora da admissão, `qualifyCreationSubjectGeneration` recusa
 * (`CREATION_PROFILE_NOT_ADMITTED`) em vez de criá-la. A família e o adulto seguem iguais.
 */
export function nativeFreeToolCreationContext(
  qualified: AuthorizedFreeToolContext,
  operation: Exclude<FreeToolAccessRequest['selection']['operation'], 'inspect'>,
) {
  const context = qualified.creationContext(operation)
  const identity = context.identity
  if (identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null)
    context.requirePriorAdmission()
  return context
}
