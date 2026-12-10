import { canonicalJson } from '@sistemazero/core/creations'
import {
  LessonCreationProofSchema,
  LessonCreationRequestSchema,
} from '@sistemazero/core/creations/lesson-creation-intent'
import {
  type AuthorizedLessonCreationContext,
  type LessonCreationAccessRequest,
  LessonCreationAccessRequestSchema,
} from '../../domain/creations/lesson-creation-context'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import type { CreationListCursor } from '../../domain/ports/creations-repository.port'
import type { LearningLessonCreationsRepository } from '../../domain/ports/learning-lesson-creations-repository.port'
import type { LessonCreationAccess } from '../../domain/ports/lesson-creation-access.port'
import { prepareCreationUpload } from './creation-application-rules'

/** Private capability, not a browser DTO. Transport must explicitly project the result. */
export class AuthorizedLessonCreationResult<T> {
  #context: AuthorizedLessonCreationContext
  #result: T
  constructor(context: AuthorizedLessonCreationContext, result: T) {
    context.assertCurrent()
    this.#context = context
    this.#result = structuredClone(result)
  }
  get result(): T {
    return structuredClone(this.#result)
  }
  /** Signing/capture uses this original source; accepted byte work uses the immutable ticket separately. */
  privateAuthority() {
    this.#context.assertCurrent()
    return this.#context
  }
}

/** No DI or HTTP here. Each operation resolves a fresh current source; no reserve lease is reused. */
export class NativeLessonCreationsService {
  constructor(
    private readonly deps: {
      access: LessonCreationAccess
      creations: LearningLessonCreationsRepository
    },
  ) {}
  private async run<T>(
    request: LessonCreationAccessRequest,
    operation: LessonCreationAccessRequest['selection']['operation'],
    work: (context: AuthorizedLessonCreationContext) => Promise<T>,
  ) {
    if (request.selection.operation !== operation) throw new LearningConflictError()
    const captured = LessonCreationAccessRequestSchema.parse(request),
      context = await this.deps.access.authorize(captured)
    context.assertCurrent()
    if (canonicalJson(context.selection) !== canonicalJson(captured.selection))
      throw new LearningConflictError()
    const result = await work(context)
    context.assertCurrent()
    return new AuthorizedLessonCreationResult(context, result)
  }
  list(
    request: LessonCreationAccessRequest,
    input: { limit: number; cursor?: CreationListCursor },
  ) {
    const command = structuredClone(input)
    return this.run(request, 'read_own', (context) => this.deps.creations.list(context, command))
  }
  get(request: LessonCreationAccessRequest) {
    return this.run(request, 'read_own', (context) => this.deps.creations.get(context))
  }
  usage(request: LessonCreationAccessRequest) {
    return this.run(request, 'read_own', (context) => this.deps.creations.usage(context))
  }
  download(request: LessonCreationAccessRequest) {
    return this.run(request, 'export_own', (context) => this.deps.creations.get(context))
  }
  /** The reserve command under the canonical upload rules; pure, before any port. */
  private reserveCommand(input: unknown) {
    const command = LessonCreationRequestSchema.parse(input)
    const prepared = prepareCreationUpload({
      tool: command.tool,
      itemId: command.blockId,
      name: command.name,
      kind: command.kind,
      itemUpdatedAt: new Date(command.itemUpdatedAt),
      bytes: command.bytes,
      thumb: command.thumb,
      fingerprint: command.contentFingerprint,
      baseRevision: command.baseRevision,
      formatVersion: command.formatVersion,
      maxReadFormatVersion: command.maxReadFormatVersion ?? undefined,
      parts: command.parts.map(({ hash, bytes, upload }) => ({
        hash,
        bytes,
        ...(upload ? { upload: true as const } : {}),
      })),
    })
    if (
      prepared.name !== command.name ||
      prepared.kind !== command.kind ||
      prepared.thumb !== command.thumb ||
      canonicalJson(prepared.limits) !== canonicalJson(command.limits)
    )
      throw new LearningConflictError()
    return command
  }
  /**
   * Write-free gate for a caller that must admit before the first write: the same command checks
   * and the same current authorization as `reserve`, without the writer. Nothing is kept; the
   * reservation resolves a fresh source again.
   */
  async authorizeReserve(request: LessonCreationAccessRequest, input: unknown): Promise<void> {
    this.reserveCommand(input)
    await this.run(request, 'reserve', async () => null)
  }
  reserve(request: LessonCreationAccessRequest, input: unknown) {
    const command = this.reserveCommand(input)
    return this.run(request, 'reserve', (context) => this.deps.creations.reserve(context, command))
  }
  intent(request: LessonCreationAccessRequest, input: { operationId: string }) {
    const command = structuredClone(input)
    return this.run(request, 'inspect_accepted', (context) =>
      this.deps.creations.intent(context, command),
    )
  }
  confirm(request: LessonCreationAccessRequest, input: unknown) {
    const proof = LessonCreationProofSchema.parse(input)
    return this.run(request, 'confirm_accepted', (context) =>
      this.deps.creations.confirm(context, proof),
    )
  }
  remove(
    request: LessonCreationAccessRequest,
    input: { baseRevision: number; maxFormatVersion: number },
  ) {
    const command = structuredClone(input)
    return this.run(request, 'remove_own', (context) =>
      this.deps.creations.remove(context, command),
    )
  }
}
