import {
  type PintaCausalAttestation,
  PintaCausalAttestationSchema,
  type PintaCausalBackfillAttestation,
  PintaCausalBackfillAttestationSchema,
  PintaCausalBindingSchema,
  type PintaCausalReservePage,
  PintaCausalReservePageSchema,
} from '@sistemazero/core/creations/pinta-causal'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  type PedagogicalVerifiedContent,
  PedagogicalVerifiedContentSchema,
} from '@sistemazero/core/pedagogical-events'
import { z } from 'zod'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import type { LearningPintaCausalRepository } from '../../../domain/ports/learning-pinta-causal-repository.port'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { DrizzlePintaCausalRepository } from './pinta-causal-units.repository'

const item = PintaCausalBindingSchema.shape.itemId,
  epoch = PintaCausalBindingSchema.shape.baseEpoch,
  revision = PintaCausalBindingSchema.shape.revision,
  reader = PintaCausalReservePageSchema.shape.reader,
  page = z.strictObject({ epoch: epoch.optional(), cursor: item.optional() }),
  pinned = z.strictObject({ epoch, itemId: item, revision }),
  operation = z.strictObject({ opId: IdentityUuidSchema })

/** Primitivas preparadas, sem DI. Geração Auth/recuperação/arquivos permanecem gates da composição U2. */
export class DrizzleLearningPintaCausalRepository implements LearningPintaCausalRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  private store(input: LearningCreationContext) {
    if (!(input instanceof LearningCreationContext)) throw new LearningIdentityUnavailableError()
    input.assertCurrent()
    const context = input
    return {
      repository: new DrizzlePintaCausalRepository(this.db, this.clock, context),
      actor: {
        ...learningSubjectCoordinates(context.identity),
        audience: learningAudience(context.identity.kind),
      },
    }
  }
  page(
    context: LearningCreationContext,
    input: { epoch?: string; cursor?: string; reader: number },
  ) {
    const command = page.extend({ reader }).parse(input),
      { repository, actor } = this.store(context)
    return repository.page(actor, command)
  }
  archivePage(context: LearningCreationContext, input: { epoch?: string; cursor?: string }) {
    const command = page.parse(input),
      { repository, actor } = this.store(context)
    return repository.archivePage(actor, command)
  }
  galleryPage(context: LearningCreationContext, input: { epoch?: string; cursor?: string }) {
    const command = page.parse(input),
      { repository, actor } = this.store(context)
    return repository.galleryPage(actor, command)
  }
  item(
    context: LearningCreationContext,
    input: { epoch: string; itemId: string; revision: number; reader: number },
  ) {
    const command = pinned.extend({ reader }).parse(input),
      { repository, actor } = this.store(context)
    return repository.item(actor, command)
  }
  archiveItem(
    context: LearningCreationContext,
    input: { epoch: string; itemId: string; revision: number },
  ) {
    const command = pinned.parse(input),
      { repository, actor } = this.store(context)
    return repository.archiveItem(actor, command)
  }
  galleryItem(context: LearningCreationContext, input: { itemId: string; revision: number }) {
    const command = pinned.omit({ epoch: true }).parse(input),
      { repository, actor } = this.store(context)
    return repository.galleryItem(actor, command)
  }
  backfillTicket(
    context: LearningCreationContext,
    input: { epoch: string; itemId: string; revision: number; reader: number },
  ) {
    const command = pinned.extend({ reader }).parse(input),
      { repository, actor } = this.store(context)
    return repository.backfillTicket(actor, command)
  }
  backfillAttest(context: LearningCreationContext, input: PintaCausalBackfillAttestation) {
    const command = PintaCausalBackfillAttestationSchema.parse(input),
      { repository, actor } = this.store(context)
    return repository.backfillAttest(actor, command)
  }
  reserve(context: LearningCreationContext, input: PintaCausalReservePage) {
    const command = PintaCausalReservePageSchema.parse(input),
      { repository, actor } = this.store(context)
    return repository.reserve(actor, command)
  }
  status(context: LearningCreationContext, input: { opId: string; cursor?: string }) {
    const command = operation.extend({ cursor: item.optional() }).parse(input),
      { repository, actor } = this.store(context)
    return repository.status(actor, command)
  }
  member(context: LearningCreationContext, input: { opId: string; itemId: string }) {
    const command = operation.extend({ itemId: item }).parse(input),
      { repository, actor } = this.store(context)
    return repository.member(actor, command)
  }
  attest(
    context: LearningCreationContext,
    input: PintaCausalAttestation,
    pedagogicalContent?: PedagogicalVerifiedContent,
  ) {
    const command = PintaCausalAttestationSchema.parse(input),
      { repository, actor } = this.store(context)
    return repository.attest(
      actor,
      command,
      pedagogicalContent ? PedagogicalVerifiedContentSchema.parse(pedagogicalContent) : undefined,
    )
  }
  abort(context: LearningCreationContext, input: { opId: string }) {
    const command = operation.parse(input),
      { repository, actor } = this.store(context)
    return repository.abort(actor, command)
  }
  commit(context: LearningCreationContext, input: { opId: string }) {
    const command = operation.parse(input),
      { repository, actor } = this.store(context)
    return repository.commit(actor, command)
  }
}
