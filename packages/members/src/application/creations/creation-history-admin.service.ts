import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionRequestSchema,
} from '@sistemazero/core/learning-identity'
import { captureHistoryIdentitySource } from '../../domain/conversations/history-identity-source'
import {
  CaptureCreationHistorySchema,
  ClassifyCreationHistorySchema,
  CreationHistoryUnavailableError,
  FreezeCreationSourceSchema,
} from '../../domain/creations/creation-history'
import type {
  CreationHistoryClassificationRepository,
  CreationHistoryPlanRepository,
  CreationHistoryPreviewReader,
  CreationSourceRepository,
} from '../../domain/ports/creation-history-repository.port'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'

type Actor = HistoryIdentityInspectionRequest['actor']

/** Operador vem da borda autenticada; corpo nunca transporta prova, SID de criança ou licença. */
export class CreationHistoryAdminService {
  constructor(
    private readonly deps: {
      source: HistoryIdentitySource
      plans: CreationHistoryPlanRepository
      classifier: CreationHistoryClassificationRepository
      preview: CreationHistoryPreviewReader
      controls: CreationSourceRepository
      clock: () => Date
    },
  ) {}

  private async inspect(actor: Actor, ids: readonly string[], startedAt?: number) {
    const started = startedAt ?? this.deps.clock().getTime(),
      request = HistoryIdentityInspectionRequestSchema.parse({ actor, ids })
    let highWater = started
    const clock = () => {
      const at = this.deps.clock(),
        now = at.getTime()
      if (
        !Number.isFinite(started) ||
        !Number.isFinite(now) ||
        now < highWater ||
        now >= started + 2000
      )
        throw new CreationHistoryUnavailableError()
      highWater = now
      return at
    }
    clock()
    try {
      const inspection = await this.deps.source.inspect(request),
        current = captureHistoryIdentitySource(inspection, request, clock)
      const assertCurrent = () => {
        try {
          current.assertCurrent()
          clock()
        } catch {
          throw new CreationHistoryUnavailableError()
        }
      }
      assertCurrent()
      return {
        authority: { inspection: current.inspection, expectedRequest: request, startedAt: started },
        assertCurrent,
      }
    } catch {
      throw new CreationHistoryUnavailableError()
    }
  }

  async capture(actor: Actor, input: unknown) {
    const command = CaptureCreationHistorySchema.parse(input),
      current = await this.inspect(actor, [actor.userId])
    const result = await this.deps.plans.capture(current.authority, command)
    current.assertCurrent()
    return result
  }
  async readPlan(actor: Actor, input: unknown) {
    const id = IdentityUuidSchema.parse(input),
      current = await this.inspect(actor, [actor.userId])
    const result = await this.deps.plans.read(current.authority, id)
    current.assertCurrent()
    return result
  }
  async preview(actor: Actor, input: unknown) {
    const id = IdentityUuidSchema.parse(input),
      operator = await this.inspect(actor, [actor.userId]),
      plan = await this.deps.plans.read(operator.authority, id)
    operator.assertCurrent()
    const ids = [...new Set(plan.items.map((item) => item.key.userId))],
      current = ids.length ? await this.inspect(actor, ids, operator.authority.startedAt) : operator
    operator.assertCurrent()
    const result = await this.deps.preview.read(current.authority, id)
    current.assertCurrent()
    operator.assertCurrent()
    return result
  }
  async classify(actor: Actor, input: unknown) {
    const command = ClassifyCreationHistorySchema.parse(input),
      current = await this.inspect(actor, [command.key.userId])
    const result = await this.deps.classifier.classify(current.authority, command)
    current.assertCurrent()
    return result
  }
  async readSource(actor: Actor) {
    const current = await this.inspect(actor, [actor.userId]),
      result = await this.deps.controls.read(current.authority)
    current.assertCurrent()
    return result
  }
  async freeze(actor: Actor, input: unknown) {
    const command = FreezeCreationSourceSchema.parse(input),
      current = await this.inspect(actor, [actor.userId])
    const result = await this.deps.controls.freeze(current.authority, command)
    current.assertCurrent()
    return result
  }
}
