import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  PintaLessonDraftSealProofSchema,
  type PintaLessonDraftTicket,
  PintaLessonDraftTicketSchema,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import { ValidationError } from '@sistemazero/core/errors'
import { awaitWithSignal } from '@sistemazero/core/http'
import { z } from 'zod'
import type { CourseSession } from '../../domain/course/course-distribution'
import { toCreationSummary } from '../../domain/creations/creation'
import {
  CreationClientOutdatedError,
  CreationRevisionMismatchError,
} from '../../domain/creations/creation.errors'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import type { CreationsRepository } from '../../domain/ports/creations-repository.port'
import type { LearningActor } from '../learning/learning.service'

/** Jornada única (J7): com a sessão atestada, o app dela também decide o curso do rascunho. */
type DraftActor = LearningActor & { accountId: string; session?: CourseSession }

import type { CommitCreationUploadService, CreationCommitOutcome } from './creations.service'
import type { LessonDraftAccessService } from './lesson-draft-access.service'

type Plan =
  | { completed: true; result: CreationCommitOutcome }
  | { completed: false; ticket: PintaLessonDraftTicket }
export class PintaLessonDraftService {
  constructor(
    private readonly creations: CreationsRepository,
    private readonly access: Pick<LessonDraftAccessService, 'assert'>,
    private readonly commitUpload: CommitCreationUploadService,
  ) {}

  private async authorize(actor: DraftActor, blockId: string, signal: AbortSignal) {
    if (![actor.userId, actor.accountId, blockId].every((id) => z.uuid().safeParse(id).success))
      throw new ValidationError('A atividade ou o perfil é inválido.')
    await awaitWithSignal(
      () =>
        this.access.assert({
          ...actor,
          audience: this.creations.audience ?? 'kids',
          tool: 'lesson-pinta',
          blockId,
          fresh: true,
        }),
      signal,
    )
    if (await awaitWithSignal(() => this.creations.isAccountDeleting(actor.accountId), signal))
      throw new AccessDeniedError('A conta está em exclusão.')
  }

  async prepare(
    actor: DraftActor,
    blockId: string,
    revision: number,
    signal: AbortSignal,
  ): Promise<Plan> {
    signal.throwIfAborted()
    if (!Number.isSafeInteger(revision) || revision < 1)
      throw new ValidationError('Revisão inválida.')
    await this.authorize(actor, blockId, signal)
    const row = await awaitWithSignal(
      () => this.creations.get(actor.userId, 'lesson-pinta', blockId),
      signal,
    )
    const audience = this.creations.audience ?? 'kids'
    if (
      !row ||
      row.userId !== actor.userId ||
      row.accountId !== actor.accountId ||
      row.itemId !== blockId ||
      row.tool !== 'lesson-pinta' ||
      (row.audience ?? 'kids') !== audience ||
      row.deletedAt
    )
      throw new CreationRevisionMismatchError()
    if (row.formatVersion > 8) throw new CreationClientOutdatedError(row.formatVersion)
    const storageRef = pintaLessonDraftSealedKey(actor.userId, blockId, revision, audience)
    if (
      row.revision === revision &&
      row.formatVersion === 8 &&
      row.storageRef === storageRef &&
      row.parts.length === 0
    ) {
      return {
        completed: true,
        result: { item: toCreationSummary(row), previousStorageKey: null, releasedStorageKeys: [] },
      }
    }
    if ((row.pending?.formatVersion ?? 1) > 8)
      throw new CreationClientOutdatedError(row.pending!.formatVersion)
    if (!row.pending || row.pending.revision !== revision || row.pending.parts.length !== 0)
      throw new CreationRevisionMismatchError()
    const pending = row.pending
    const ticket = PintaLessonDraftTicketSchema.safeParse({
      protocol: PINTA_LESSON_STORAGE_PROTOCOL,
      userId: actor.userId,
      accountId: actor.accountId,
      blockId,
      audience,
      revision,
      formatVersion: pending.formatVersion,
      bytes: pending.bytes,
      name: pending.name,
      kind: pending.kind,
      contentFingerprint: pending.contentFingerprint,
    })
    if (!ticket.success)
      throw new ValidationError('Guarde novamente o desenho completo antes de confirmar.')
    signal.throwIfAborted()
    return { completed: false, ticket: ticket.data }
  }

  async commit(
    actor: DraftActor,
    blockId: string,
    raw: unknown,
    signal: AbortSignal,
  ): Promise<CreationCommitOutcome> {
    const proof = PintaLessonDraftSealProofSchema.safeParse(raw)
    if (
      !proof.success ||
      proof.data.ticket.userId !== actor.userId ||
      proof.data.ticket.accountId !== actor.accountId ||
      proof.data.ticket.blockId !== blockId ||
      proof.data.ticket.audience !== (this.creations.audience ?? 'kids')
    )
      throw new ValidationError('A confirmação privada do desenho é inválida.')
    await this.authorize(actor, blockId, signal)
    return await awaitWithSignal(
      () =>
        this.commitUpload.execute({
          userId: actor.userId,
          tool: 'lesson-pinta',
          itemId: blockId,
          revision: proof.data.ticket.revision,
          pintaLessonProof: proof.data,
        }),
      signal,
    )
  }
}
