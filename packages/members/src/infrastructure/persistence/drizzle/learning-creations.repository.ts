import {
  type LearningStorageContext,
  LearningStorageContextSchema,
} from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import { creationStorageKey } from '../../../domain/creations/creation'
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
class QualifiedLearningCreationsRepository implements LearningCreationsRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
    private readonly factory: typeof learningCreationStore,
    private readonly physicalStore: 'legacy_bound' | 'canonical',
  ) {}
  private store(input: LearningStorageContext) {
    const context = LearningStorageContextSchema.parse(input)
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
    return {
      store: this.factory(this.db, context, clock),
      owner: learningSubjectCoordinates(window.identity),
      audience: learningAudience(window.identity.kind),
      at: window.started,
    }
  }
  list(
    context: LearningStorageContext,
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
  get(context: LearningStorageContext, query: z.infer<typeof item>) {
    const captured = item.parse(query),
      { store, owner } = this.store(context)
    return store.get(owner.userId, captured.tool, captured.itemId)
  }
  usage(context: LearningStorageContext) {
    const { store, owner } = this.store(context)
    return store.usage(owner.userId)
  }
  reserve(context: LearningStorageContext, input: LearningCreationUpload) {
    const captured = structuredClone(input),
      { store, owner, at } = this.store(context)
    item.parse({ tool: captured.tool, itemId: captured.itemId })
    return store.reserveUpload({ ...captured, ...owner, now: at })
  }
  commit(context: LearningStorageContext, input: LearningCreationCommit) {
    const captured = structuredClone(input),
      { paletteProof, ...command } = captured,
      { store, owner, audience, at } = this.store(context)
    item.parse({ tool: captured.tool, itemId: captured.itemId })
    return store.commit({
      ...command,
      userId: owner.userId,
      now: at,
      storageRef:
        (this.physicalStore === 'canonical' ? `subject-creations/v1/${context.kind}/` : '') +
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
  remove(context: LearningStorageContext, input: LearningCreationDelete) {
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
  paletteHead(context: LearningStorageContext) {
    const { store, owner, audience } = this.store(context)
    return store.getPaletteHead({ ...owner, audience })
  }
  paletteTicket(context: LearningStorageContext, input: { nonce: string; revision: number }) {
    const captured = ticket.parse(input),
      { store, owner, audience, at } = this.store(context)
    return store.getPaletteTicket({ ...owner, audience }, captured.nonce, captured.revision, at)
  }
  studioHead(context: LearningStorageContext, input: { itemId: string }) {
    const captured = z.strictObject({ itemId: item.shape.itemId }).parse(input),
      { store, owner, audience } = this.store(context)
    return store.getStudioSealHead({ ...owner, audience, itemId: captured.itemId })
  }
  studioTicket(
    context: LearningStorageContext,
    input: { itemId: string; nonce: string; revision: number },
  ) {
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
export class DrizzleLearningCreationsRepository extends QualifiedLearningCreationsRepository {
  constructor(db: Database, clock: () => Date) {
    super(db, clock, learningCreationStore, 'legacy_bound')
  }
}

/** API preparada da U1b; a integração aguarda classificação, recuperação e corte completo de arquivos. */
export class DrizzleCanonicalLearningCreationsRepository extends QualifiedLearningCreationsRepository {
  constructor(db: Database, clock: () => Date) {
    super(db, clock, canonicalLearningCreationStore, 'canonical')
  }
}
