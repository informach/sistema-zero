import { canonicalJson } from '@sistemazero/core/creations'
import {
  type CurrentOwnedLessonOperation,
  type CurrentOwnedLessonRequest,
  CurrentOwnedLessonRequestSchemas,
  canonicalCurrentOwnedLessonResult,
  currentOwnedLessonReplySchema,
} from '@sistemazero/core/creations/current-owned-lesson'
import { resolveCreationPartKey } from '@sistemazero/core/creations/studio-sealed-storage'
import { sha256Hex } from '@sistemazero/core/security'
import { creationStorageKey } from '../../domain/creations/creation'
import { CreationRevisionMismatchError } from '../../domain/creations/creation.errors'
import { LearningCreationContext } from '../../domain/creations/learning-creation-context'
import type {
  AuthorizedLessonCreationContext,
  LessonCreationSelection,
} from '../../domain/creations/lesson-creation-context'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { CreationsRepository } from '../../domain/ports/creations-repository.port'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type { LessonCreationAccess } from '../../domain/ports/lesson-creation-access.port'
import { prepareCreationUpload, projectCreationReservation } from './creation-application-rules'
import {
  CommitCreationUploadService,
  DeleteCreationService,
  GetCreationDownloadService,
  ListCreationsService,
  legacyCreationLocation,
} from './creations.service'
import { PintaLessonDraftService } from './pinta-lesson-draft.service'

type Authority = LearningCreationContext | AuthorizedLessonCreationContext
type AnyRequest = CurrentOwnedLessonRequest<CurrentOwnedLessonOperation>
/** A current nominal façade over the historical storage engine; never a canonical cutover. */
export class CurrentOwnedLessonService {
  constructor(
    private readonly deps: {
      actors: CurrentLearningActorAuthority
      access: LessonCreationAccess
      store(authority: Authority): CreationsRepository
      clock: () => Date
    },
  ) {}

  private async authority(operation: CurrentOwnedLessonOperation, command: AnyRequest) {
    const started = this.deps.clock().getTime()
    if (operation === 'list') {
      const origin = await this.deps.actors.resolve(command.actor)
      if (
        canonicalJson(origin.actor) !== canonicalJson(command.actor) ||
        origin.kind !== 'adult_account'
      )
        throw new LearningIdentityUnavailableError()
      const creation = LearningCreationContext.capture(origin, this.deps.clock)
      creation.restrictUntil(new Date(started + 2000).toISOString())
      return { authority: creation, creation }
    }
    if (!('itemId' in command.input)) throw new LearningIdentityUnavailableError()
    const selection: LessonCreationSelection = {
      operation:
        operation === 'reserve' || operation === 'pinta-seal-prepare'
          ? 'reserve'
          : operation === 'remove'
            ? 'remove_own'
            : operation === 'download'
              ? 'export_own'
              : operation === 'confirm' || operation === 'pinta-seal-confirm'
                ? 'confirm_accepted'
                : 'inspect_accepted',
      tool: command.input.tool,
      blockId: command.input.itemId,
    }
    const authority = await this.deps.access.authorize({
      purpose: 'lesson_creation_access_v1',
      actor: command.actor,
      selection,
    })
    if (
      canonicalJson(authority.selection) !== canonicalJson(selection) ||
      authority.identity.kind !== 'adult_account' ||
      authority.identity.accountId !== command.actor.accountId
    )
      throw new LearningIdentityUnavailableError()
    const creation = authority.creationContext(selection.operation)
    creation.restrictUntil(new Date(started + 2000).toISOString())
    return { authority, creation }
  }
  private async run<O extends CurrentOwnedLessonOperation>(
    operation: O,
    command: AnyRequest,
    work: (store: CreationsRepository, authority: Authority) => Promise<unknown>,
  ) {
    const { authority, creation } = await this.authority(operation, command)
    authority.assertCurrent()
    const result = await work(this.deps.store(authority), authority)
    authority.assertCurrent()
    // Exact JSON transport (Dates -> instants), validated before hashing/returning.
    const wire: unknown = JSON.parse(JSON.stringify(result))
    const reply = currentOwnedLessonReplySchema(operation).parse({
      operation,
      request: command,
      receipt: creation.adultOwnReadReceipt(),
      generationCreatedAt: creation.authCreatedAtUTC6,
      result: wire,
      resultHash: sha256Hex(canonicalCurrentOwnedLessonResult(wire)),
    })
    authority.assertCurrent()
    return reply
  }
  list(raw: unknown) {
    const c = CurrentOwnedLessonRequestSchemas.list.parse(raw)
    return this.run('list', c, (store) =>
      new ListCreationsService(store).execute(c.actor.accountId, c.input.tool, c.input),
    )
  }
  download(raw: unknown) {
    const c = CurrentOwnedLessonRequestSchemas.download.parse(raw)
    return this.run('download', c, (store) =>
      new GetCreationDownloadService(store).execute(
        c.actor.accountId,
        c.input.tool,
        c.input.itemId,
      ),
    )
  }
  reserve(raw: unknown) {
    const c = CurrentOwnedLessonRequestSchemas.reserve.parse(raw)
    return this.run('reserve', c, async (store) => {
      const prepared = prepareCreationUpload({
        ...c.input,
        itemUpdatedAt: new Date(c.input.itemUpdatedAt),
      })
      const result = await store.reserveUpload({
        ...prepared,
        userId: c.actor.accountId,
        accountId: c.actor.accountId,
        now: this.deps.clock(),
      })
      return projectCreationReservation(
        result,
        prepared,
        legacyCreationLocation(c.actor.accountId, 'adult'),
      )
    })
  }
  confirmPrepare(raw: unknown) {
    const c = CurrentOwnedLessonRequestSchemas['confirm-prepare'].parse(raw)
    return this.run('confirm-prepare', c, async (store) => {
      const { tool, itemId, revision } = c.input,
        row = await store.get(c.actor.accountId, tool, itemId)
      if (!row || row.deletedAt || row.accountId !== c.actor.accountId)
        throw new CreationRevisionMismatchError()
      const accepted = row.revision === revision && row.storageRef !== null,
        content = accepted ? row : row.pending
      if (!content || content.revision !== revision) throw new CreationRevisionMismatchError()
      return {
        accepted,
        revision,
        formatVersion: content.formatVersion,
        storageKey: accepted
          ? row.storageRef
          : creationStorageKey(c.actor.accountId, tool, itemId, revision, 'adult'),
        bytes: content.bytes,
        parts: content.parts.map((p) => ({
          ...p,
          storageKey: resolveCreationPartKey(
            { userId: c.actor.accountId, tool, itemId, audience: 'adult' },
            p,
          ),
        })),
      }
    })
  }
  confirm(raw: unknown) {
    const c = CurrentOwnedLessonRequestSchemas.confirm.parse(raw)
    return this.run('confirm', c, (store) =>
      new CommitCreationUploadService(store, this.deps.clock).execute({
        userId: c.actor.accountId,
        ...c.input,
      }),
    )
  }
  remove(raw: unknown) {
    const c = CurrentOwnedLessonRequestSchemas.remove.parse(raw)
    return this.run('remove', c, (store) =>
      new DeleteCreationService(store, this.deps.clock).execute(
        c.actor.accountId,
        c.input.tool,
        c.input.itemId,
        c.input.baseRevision,
        c.input.maxFormatVersion,
      ),
    )
  }
  private pinta(store: CreationsRepository, authority: Authority) {
    return new PintaLessonDraftService(
      store,
      {
        assert: async (request) => {
          if (
            !('selection' in authority) ||
            authority.selection.tool !== 'lesson-pinta' ||
            authority.selection.blockId !== request.blockId ||
            authority.identity.kind !== 'adult_account' ||
            authority.identity.accountId !== request.accountId ||
            request.userId !== request.accountId
          )
            throw new LearningIdentityUnavailableError()
          authority.assertCurrent()
        },
      },
      new CommitCreationUploadService(store, this.deps.clock),
    )
  }
  pintaSealPrepare(raw: unknown) {
    const c = CurrentOwnedLessonRequestSchemas['pinta-seal-prepare'].parse(raw)
    return this.run('pinta-seal-prepare', c, (store, authority) =>
      this.pinta(store, authority).prepare(
        {
          userId: c.actor.accountId,
          accountId: c.actor.accountId,
          subjectKind: 'adult_account',
          privileged: false,
        },
        c.input.itemId,
        c.input.revision,
        new AbortController().signal,
      ),
    )
  }
  pintaSealConfirm(raw: unknown) {
    const c = CurrentOwnedLessonRequestSchemas['pinta-seal-confirm'].parse(raw)
    return this.run('pinta-seal-confirm', c, (store, authority) =>
      this.pinta(store, authority).commit(
        {
          userId: c.actor.accountId,
          accountId: c.actor.accountId,
          subjectKind: 'adult_account',
          privileged: false,
        },
        c.input.itemId,
        c.input.proof,
        new AbortController().signal,
      ),
    )
  }
}
