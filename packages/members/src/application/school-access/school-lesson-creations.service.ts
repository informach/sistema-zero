import { creationStorageKey } from '@sistemazero/core/creations'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { PINTA_LESSON_STORAGE_PROTOCOL } from '@sistemazero/core/creations/pinta-lesson-storage'
import {
  type LearningStorageIdentity,
  type SchoolLearningDeliveryActor,
  SchoolLearningDeliveryActorSchema,
} from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import {
  type CreationRecord,
  type CreationSummary,
  toCreationSummary,
} from '../../domain/creations/creation'
import {
  type LessonCreationAccessRequest,
  LessonCreationAccessRequestSchema,
  type LessonCreationSelection,
} from '../../domain/creations/lesson-creation-context'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type {
  AuthorizedLessonCreationResult,
  NativeLessonCreationsService,
} from '../creations/native-lesson-creations.service'
import type { SchoolLearningExecutionRequest } from '../learning/learning-execution-request'
import type { SchoolLearningAdmissionService } from './school-learning-admission.service'

/** Only a confirmed, live revision is a stored draft (a reservation alone is not). */
function stored(record: CreationRecord | null): CreationRecord | null {
  return record && !record.deletedAt && record.revision > 0 && record.storageRef ? record : null
}

/**
 * Revisão do C2b: the lesson drawing is sealed when the stored object is the definitive key of its
 * revision (the BFF seals it from the upload address before Members confirms, in C1). The tablet
 * takes this state from the server, never assumes it.
 */
function sealedLessonPinta(
  record: CreationRecord,
  source: { identity: LearningStorageIdentity; generationCreatedAt: string },
) {
  if (
    record.tool !== 'lesson-pinta' ||
    record.formatVersion !== 8 ||
    record.parts.length !== 0 ||
    source.identity.kind !== 'learner_profile'
  )
    return false
  return (
    record.storageRef ===
    canonicalLessonCreationObjectKey(
      source.identity,
      source.generationCreatedAt,
      creationStorageKey(
        source.identity.profileId,
        'lesson-pinta',
        record.itemId,
        record.revision,
        'kids',
      ),
    )
  )
}

/**
 * The read projection shared by the badge (C1) and the taken profile at home (C3b): the public
 * summary of the confirmed revision and, only for the sealed lesson drawing, the seal.
 */
export function projectLessonCreationRead(
  result: AuthorizedLessonCreationResult<CreationRecord | null>,
): SchoolLessonCreationRead {
  const record = stored(result.result)
  if (!record) return { item: null }
  const context = result.privateAuthority()
  return {
    item: toCreationSummary(record),
    ...(sealedLessonPinta(record, {
      identity: context.identity,
      generationCreatedAt: context.generationCreatedAt,
    })
      ? { pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL }
      : {}),
  }
}

/**
 * The download projection shared by C1 and C3b: the record of the confirmed revision plus the
 * private source (identity and generation) that the BFF uses to derive the only addresses it signs.
 */
export function projectLessonCreationDownload(
  result: AuthorizedLessonCreationResult<CreationRecord | null>,
) {
  const context = result.privateAuthority(),
    record = stored(result.result)
  return {
    item: record ? toCreationSummary(record) : null,
    storageRef: record ? record.storageRef : null,
    // Os rascunhos da aula só têm partes numeradas (a parte selada é só do Estúdio livre): uma
    // parte sem revisão aqui é defeito do registro, nunca um endereço a assinar.
    parts: record
      ? record.parts.map((part) => {
          if (!('rev' in part)) throw new LearningConflictError()
          return { hash: part.hash, bytes: part.bytes, rev: part.rev }
        })
      : [],
    source: {
      identity: structuredClone(context.identity),
      generationCreatedAt: context.generationCreatedAt,
    },
  }
}

/** The lesson draft that a badge session addresses. The browser never chooses the subject. */
export const SchoolLessonCreationTargetSchema = z
  .strictObject({
    actor: SchoolLearningDeliveryActorSchema,
    tool: z.enum(['lesson-studio', 'lesson-pinta', 'lesson-molda', 'lesson-pensa']),
    blockId: z.uuid(),
    lessonId: z.uuid(),
  })
  .readonly()
export type SchoolLessonCreationTarget = z.infer<typeof SchoolLessonCreationTargetSchema>

/** The tablet read: the public summary and, only for the sealed lesson drawing, the seal. */
export interface SchoolLessonCreationRead {
  item: CreationSummary | null
  pintaLessonStorage?: typeof PINTA_LESSON_STORAGE_PROTOCOL
}

/**
 * C1 (Sistema Zero Escola): the school lesson drafts over the canonical writer. Only the badge
 * actor reaches this service; it never accepts an account, parental or support actor, a FREE
 * receipt or a permission captured for another operation. Each call builds its own access request
 * and resolves a fresh current source; nothing is cached between operations.
 *
 * Admission is explicit and happens only before a reservation (the first write), after a
 * write-free authorization of that reservation. Reads never admit: an unadmitted profile has no
 * canonical files, and a GET must not materialize it.
 */
export class SchoolLessonCreationsService {
  constructor(
    private readonly deps: {
      creations: Pick<
        NativeLessonCreationsService,
        'authorizeReserve' | 'get' | 'download' | 'reserve' | 'intent' | 'confirm' | 'remove'
      >
      admission: Pick<SchoolLearningAdmissionService, 'prepare'>
      /** Private request for the forwarded claims; each effect resolves Auth again. */
      schoolRequest: (actor: SchoolLearningDeliveryActor) => SchoolLearningExecutionRequest
    },
  ) {}

  private request(
    input: SchoolLessonCreationTarget,
    operation: LessonCreationSelection['operation'],
  ): LessonCreationAccessRequest {
    const target = SchoolLessonCreationTargetSchema.parse(input)
    return LessonCreationAccessRequestSchema.parse({
      purpose: 'lesson_creation_access_v1',
      actor: target.actor,
      selection: {
        operation,
        tool: target.tool,
        blockId: target.blockId.toLowerCase(),
        lessonId: target.lessonId.toLowerCase(),
      },
    })
  }

  /**
   * Summary of the current revision, or `null` when nothing was stored. Never admits. A lesson
   * drawing says whether the stored object is the sealed one (`pintaLessonStorage`).
   */
  async read(target: SchoolLessonCreationTarget): Promise<SchoolLessonCreationRead> {
    return projectLessonCreationRead(
      await this.deps.creations.get(this.request(target, 'read_own')),
    )
  }

  /**
   * The record of the current revision plus the private source (identity and generation) that
   * the BFF uses to derive and sign the only addresses it may read. Never admits.
   */
  async download(target: SchoolLessonCreationTarget) {
    return projectLessonCreationDownload(
      await this.deps.creations.download(this.request(target, 'export_own')),
    )
  }

  /**
   * Explicit admission (current badge and current seat) precedes the first write, and comes only
   * after the body and the lesson/block are accepted without writing: a malformed request or a
   * block outside the license never admits the profile.
   */
  async reserve(target: SchoolLessonCreationTarget, request: unknown) {
    const access = this.request(target, 'reserve')
    if (access.actor.kind !== 'school_student') throw new LearningIdentityUnavailableError()
    await this.deps.creations.authorizeReserve(access, request)
    const admission = await this.deps.admission.prepare(this.deps.schoolRequest(access.actor))
    if (admission.profileId !== access.actor.school.profileId)
      throw new LearningIdentityUnavailableError()
    const result = await this.deps.creations.reserve(access, request)
    return result.result
  }

  async intent(target: SchoolLessonCreationTarget, operationId: string) {
    const result = await this.deps.creations.intent(this.request(target, 'inspect_accepted'), {
      operationId: z.uuid().parse(operationId),
    })
    return result.result
  }

  /** The proof was produced from the immutable intent; confirmation resolves a new source. */
  async confirm(target: SchoolLessonCreationTarget, proof: unknown) {
    const result = await this.deps.creations.confirm(
      this.request(target, 'confirm_accepted'),
      proof,
    )
    const { result: commit, intent } = result.result
    return { result: commit, intent }
  }

  async remove(
    target: SchoolLessonCreationTarget,
    input: { baseRevision: number; maxFormatVersion: number },
  ) {
    const result = await this.deps.creations.remove(this.request(target, 'remove_own'), input)
    return { result: result.result.result }
  }
}
