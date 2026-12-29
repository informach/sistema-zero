import { InstitutionIdentityReceiptSchema } from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import type {
  BeginIdentityIntent,
  IdentityGateway,
  IdentityIntent,
  IdentityIntentRepository,
} from '../domain/identity-sync'
import { UpstreamUnavailableError } from '../domain/invitation'

/** A fila é durável. Chamadas HTTP nunca acontecem dentro de uma transação do repositório. */
export class InstitutionIdentityService {
  constructor(
    private readonly deps: {
      repo: IdentityIntentRepository
      gateway: IdentityGateway
      logger: Logger
      clock?: () => Date
    },
  ) {}

  private now(): Date {
    return this.deps.clock?.() ?? new Date()
  }

  async begin(input: BeginIdentityIntent): Promise<IdentityIntent | null> {
    return this.deps.repo.begin(input, this.now())
  }

  async synchronize(sourceRef: string): Promise<IdentityIntent | null> {
    // Preparo, confirmação local e ativação são transições explícitas. O limite não é retry
    // cego: uma falha externa é persistida e retorna ao chamador como pendência.
    for (let step = 0; step < 6; step++) {
      const intent = await this.deps.repo.find(sourceRef)
      if (!intent || intent.acknowledgedVersion === intent.version) return intent
      let response: import('../domain/invitation').GatewayResult
      try {
        response = await this.deps.gateway.applyIdentitySource({
          sourceRef: intent.sourceRef,
          version: intent.version,
          state: intent.state,
          scope: intent.scope,
        })
      } catch {
        response = { status: 503, body: null }
      }
      const errorCode = (response.body as { error?: { code?: unknown } } | null)?.error?.code
      if (
        response.status === 404 &&
        intent.state !== 'ended' &&
        (errorCode === 'PROFILE_NOT_FOUND' || errorCode === 'USER_NOT_FOUND')
      ) {
        this.deps.logger.warn('institutions.identity.subject_missing', {
          entityKind: intent.entityKind,
          entityId: intent.entityId,
          code: errorCode,
        })
        await this.deps.repo.rejectMissingSubject(intent, this.now())
        continue
      }
      const parsed =
        response.status === 200 ? InstitutionIdentityReceiptSchema.safeParse(response.body) : null
      if (
        parsed?.success &&
        parsed.data.sourceRef === intent.sourceRef &&
        parsed.data.version > intent.version
      )
        continue
      if (
        !parsed?.success ||
        parsed.data.sourceRef !== intent.sourceRef ||
        parsed.data.version !== intent.version ||
        parsed.data.state !== intent.state ||
        (intent.state !== 'ended' && parsed.data.linkId === null) ||
        (intent.state === 'active' && !parsed.data.active)
      ) {
        await this.deps.repo.failed(intent, response.status, this.now())
        this.deps.logger.warn('institutions.identity.sync_pending', {
          institutionId: intent.scope.institutionId,
          entityKind: intent.entityKind,
          entityId: intent.entityId,
          version: intent.version,
          status: response.status,
        })
        throw new UpstreamUnavailableError(
          'A atualização do vínculo está pendente. Vamos concluir sem criar outro acesso.',
        )
      }
      await this.deps.repo.acknowledge(intent, parsed.data, this.now())
    }
    const current = await this.deps.repo.find(sourceRef)
    if (current && current.acknowledgedVersion < current.version)
      await this.deps.repo.failed(current, 409, this.now())
    throw new UpstreamUnavailableError(
      'O vínculo mudou durante a atualização. A operação continua pendente.',
    )
  }

  /** Retorna se havia entregas pendentes; falha continua sendo propagada ao chamador. */
  async synchronizeEntity(kind: IdentityIntent['entityKind'], id: string): Promise<boolean> {
    const pending = await this.deps.repo.pendingFor(kind, id)
    for (const sourceRef of pending) await this.synchronize(sourceRef)
    return pending.length > 0
  }

  async runCycle(): Promise<void> {
    for (const sourceRef of await this.deps.repo.pending(this.now(), 100)) {
      try {
        await this.synchronize(sourceRef)
      } catch (error) {
        this.deps.logger.warn('institutions.identity.retry_pending', {
          reason: error instanceof Error ? error.name : 'unknown',
        })
      }
    }
  }
}
