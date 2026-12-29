import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  CaptureCreationHistorySchema,
  ClassifyCreationHistorySchema,
  FreezeCreationSourceSchema,
} from '../../domain/creations/creation-history'
import type {
  CreationHistoryClassificationRepository,
  CreationHistoryPlanRepository,
  CreationHistoryPreviewReader,
  CreationSourceRepository,
} from '../../domain/ports/creation-history-repository.port'
import type { HistoryIdentitySource } from '../../domain/ports/history-identity-source.port'
import {
  type CreationHistoryActor,
  inspectCreationHistoryAuthority,
} from './creation-history-authority'

type Actor = CreationHistoryActor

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

  private inspect(actor: Actor, ids: readonly string[], startedAt?: number) {
    return inspectCreationHistoryAuthority(this.deps, actor, ids, startedAt)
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
