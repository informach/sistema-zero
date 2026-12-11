import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import { creationStorageKey } from '../../../domain/creations/creation'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { captureLearningStorageWindow } from '../../../domain/learning/learning-storage-window'
import type { CreationListCursor } from '../../../domain/ports/creations-repository.port'
import type {
  LearningCreationCommit,
  LearningCreationDelete,
  LearningCreationsRepository,
  LearningCreationUpload,
} from '../../../domain/ports/learning-creations-repository.port'
import { canonicalLearningCreationStore, learningCreationStore } from './creations.repository'
import type { Database } from './db'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'

const item = z.strictObject({
  tool: z.enum(['studio', 'pinta', 'molda']),
  itemId: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
})
const ticket = z.strictObject({ nonce: z.uuid(), revision: z.number().int().positive() })

/** Mesmas primitivas do legado, com coordenadas e hora derivadas exclusivamente da prova original. */
class QualifiedLearningCreationsRepository<Context>
  implements LearningCreationsRepository<Context>
{
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly factory: (
      db: Database,
      input: Context,
      clock: () => Date,
    ) => ReturnType<typeof learningCreationStore>,
    private readonly capture: (input: Context) => LearningStorageContext,
    private readonly physicalStore: 'legacy_bound' | 'canonical',
  ) {}
  private store(input: Context) {
    const context = LearningStorageContextSchema.parse(this.capture(input))
    if (context.kind === 'adult_account' && !context.executionWindow)
      throw new LearningIdentityUnavailableError()
    let last = -Infinity
    const clock = () => {
      const at = this.clock()
      if (!Number.isFinite(at.getTime()) || at.getTime() < last)
        throw new LearningIdentityUnavailableError()
      last = at.getTime()
      return at
    }
    const window = captureLearningStorageWindow(context, clock)
    const { userId, accountId } = learningSubjectCoordinates(window.identity)
    return {
      store: this.factory(this.db, input, clock),
      // O namespace do sujeito pertence ao store qualificado; o tíquete usa só estas coordenadas.
      owner: { userId, accountId },
      audience: learningAudience(window.identity.kind),
      at: window.started,
      namespace: context.kind,
    }
  }
  list(
    context: Context,
    query: { tool: 'studio' | 'pinta' | 'molda'; limit: number; cursor?: CreationListCursor },
  ) {
    const captured = structuredClone(query),
      { store, owner } = this.store(context)
    z.enum(['studio', 'pinta', 'molda']).parse(captured.tool)
    z.number().int().min(1).max(500).parse(captured.limit)
    return store.listPage(owner.userId, captured.tool, {
      limit: captured.limit,
      ...(captured.cursor ? { cursor: captured.cursor } : {}),
    })
  }
  get(context: Context, query: z.infer<typeof item>) {
    const captured = item.parse(query),
      { store, owner } = this.store(context)
    return store.get(owner.userId, captured.tool, captured.itemId)
  }
  usage(context: Context) {
    const { store, owner } = this.store(context)
    return store.usage(owner.userId)
  }
  reserve(context: Context, input: LearningCreationUpload) {
    const captured = structuredClone(input),
      { store, owner, at } = this.store(context)
    item.parse({ tool: captured.tool, itemId: captured.itemId })
    return store.reserveUpload({ ...captured, ...owner, now: at })
  }
  commit(context: Context, input: LearningCreationCommit) {
    const captured = structuredClone(input),
      { paletteProof, ...command } = captured,
      { store, owner, audience, at, namespace } = this.store(context)
    item.parse({ tool: captured.tool, itemId: captured.itemId })
    return store.commit({
      ...command,
      userId: owner.userId,
      now: at,
      storageRef:
        (this.physicalStore === 'canonical' ? `subject-creations/v1/${namespace}/` : '') +
        creationStorageKey(
          owner.userId,
          captured.tool,
          captured.itemId,
          captured.revision,
          audience,
        ),
      paletteProof: paletteProof ? { ...paletteProof, accountId: owner.accountId } : undefined,
    })
  }
  remove(context: Context, input: LearningCreationDelete) {
    const captured = structuredClone(input),
      { store, owner, at } = this.store(context)
    item.parse({ tool: captured.tool, itemId: captured.itemId })
    return store.softDelete(
      owner.userId,
      captured.tool,
      captured.itemId,
      captured.baseRevision,
      at,
      captured.maxFormatVersion ?? 1,
      captured.paletteWrite ? { ...captured.paletteWrite, accountId: owner.accountId } : undefined,
      captured.studioSeal ? { ...captured.studioSeal, accountId: owner.accountId } : undefined,
    )
  }
  numberedIntent(
    context: Context,
    input: { tool: 'pinta' | 'molda'; itemId: string; operationId: string },
  ) {
    const captured = z
        .strictObject({
          tool: z.enum(['pinta', 'molda']),
          itemId: item.shape.itemId,
          operationId: z.uuid(),
        })
        .parse(input),
      { store } = this.store(context)
    if (this.physicalStore !== 'canonical') throw new LearningIdentityUnavailableError()
    return store.getNumberedIntent(captured)
  }
  paletteHead(context: Context) {
    const { store, owner, audience } = this.store(context)
    return store.getPaletteHead({ ...owner, audience })
  }
  paletteTicket(context: Context, input: { nonce: string; revision: number }) {
    const captured = ticket.parse(input),
      { store, owner, audience, at } = this.store(context)
    return store.getPaletteTicket({ ...owner, audience }, captured.nonce, captured.revision, at)
  }
  studioHead(context: Context, input: { itemId: string }) {
    const captured = z.strictObject({ itemId: item.shape.itemId }).parse(input),
      { store, owner, audience } = this.store(context)
    return store.getStudioSealHead({ ...owner, audience, itemId: captured.itemId })
  }
  studioTicket(context: Context, input: { itemId: string; nonce: string; revision: number }) {
    const captured = ticket.extend({ itemId: item.shape.itemId }).parse(input),
      { store, owner, audience, at } = this.store(context)
    return store.getStudioSealTicket(
      { ...owner, audience, itemId: captured.itemId },
      captured.nonce,
      captured.revision,
      at,
    )
  }
}

/** Checkpoint U1a preservado como referência preparada; não é fallback do store canônico. */
export class DrizzleLearningCreationsRepository extends QualifiedLearningCreationsRepository<LearningStorageContext> {
  constructor(db: Database, clock: () => Date) {
    super(db, clock, learningCreationStore, (input) => input, 'legacy_bound')
  }
}

/** API preparada da U1b; a integração aguarda classificação, recuperação e corte completo de arquivos. */
export class DrizzleCanonicalLearningCreationsRepository extends QualifiedLearningCreationsRepository<LearningCreationContext> {
  constructor(db: Database, clock: () => Date) {
    super(
      db,
      clock,
      canonicalLearningCreationStore,
      (input) => {
        if (!(input instanceof LearningCreationContext))
          throw new LearningIdentityUnavailableError()
        input.assertCurrent()
        return input.storage
      },
      'canonical',
    )
  }
}
