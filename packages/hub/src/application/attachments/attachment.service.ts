import type {
  Attachment,
  AttachmentKind,
  AttachmentLimits,
} from '../../domain/attachment/attachment'
import { isAttachmentKind } from '../../domain/attachment/attachment'
import {
  AccessDeniedError,
  AttachmentNotFoundError,
  AttachmentTooLargeError,
  AttachmentTypeNotAllowedError,
} from '../../domain/hub-errors'
import {
  HubInstitutionAuthorityUnavailableError,
  hubSubjectSnapshot,
  sameHubSubject,
} from '../../domain/identity/hub-general-context'
import type { AttachmentRepository } from '../../domain/ports/attachment-repository.port'
import type { CommunityReadRepository } from '../../domain/ports/community-read-repository.port'
import type { ThreadRepository } from '../../domain/ports/thread-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type { AccessResolutionService, Actor } from '../access/access-resolution.service'
import { ownsGeneralContent, requireHubGeneralActor } from '../access/general-actor'

const MAX_MIME = 255
const MAX_NAME = 300
/** Toda chave de UGC mora no bucket privado, referenciada por `r2ugc:<key>`. */
const STORAGE_REF_PREFIX = 'r2ugc:'

export interface RegisterAttachmentCommand {
  kind: AttachmentKind
  mime: string
  sizeBytes: number
  originalName: string
  /** Chave no R2 (`r2ugc:<key>`), gerada pelo BFF que mintou o presigned PUT. */
  storageRef: string
}

/** Devolvido ao BFF (e SÓ a ele) para mintar o presigned GET. */
export interface ResolvedAttachment {
  id: string
  storageRef: string
  mime: string
  kind: AttachmentKind
  originalName: string
  sizeBytes: number
  checkedAt: string
  validUntil: string
}

/**
 * Registra metadados de anexo (em `pending_upload`) e resolve o `storageRef` para
 * o BFF servir o arquivo. O R2 vive no member-shell; o hub só guarda o metadado e
 * é a autoridade de acesso. Limites de tipo/tamanho são validados aqui (não se
 * confia no cliente) e ecoados pelo presign do BFF.
 */
export class AttachmentService {
  constructor(
    private readonly attachments: AttachmentRepository,
    private readonly read: CommunityReadRepository,
    private readonly access: AccessResolutionService,
    private readonly threads: ThreadRepository,
    private readonly limits: AttachmentLimits,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

  async register(actor: Actor, cmd: RegisterAttachmentCommand): Promise<{ id: string }> {
    const context = requireHubGeneralActor(actor)
    if (!isAttachmentKind(cmd.kind)) throw new AttachmentTypeNotAllowedError()
    const max = this.limits.maxBytesByKind[cmd.kind]
    if (!Number.isInteger(cmd.sizeBytes) || cmd.sizeBytes <= 0 || cmd.sizeBytes > max) {
      throw new AttachmentTooLargeError()
    }
    const mime = cmd.mime.trim()
    const originalName = cmd.originalName.trim()
    const storageRef = cmd.storageRef.trim()
    if (!mime || mime.length > MAX_MIME) throw new AttachmentTypeNotAllowedError()
    if (!originalName || originalName.length > MAX_NAME || !storageRef) {
      throw new AttachmentTypeNotAllowedError()
    }
    // O `storageRef` é opaco para o hub, mas tem de apontar para o bucket de UGC —
    // não aceitar referência arbitrária (defesa, mesmo o chamador sendo o BFF).
    if (!storageRef.startsWith(STORAGE_REF_PREFIX)) {
      throw new ValidationError('storageRef inválido (esperado prefixo r2ugc:)')
    }
    const created = await this.attachments.create({
      id: this.newId(),
      ownerId: actor.userId,
      context,
      kind: cmd.kind,
      storageRef,
      mime,
      sizeBytes: cmd.sizeBytes,
      originalName,
      now: this.clock(),
    })
    return { id: created.id }
  }

  /**
   * Autoriza e devolve o `storageRef` ao BFF. `pending_upload` só o próprio dono
   * resolve (preview do próprio upload); `ready` exige acesso ao conteúdo-pai
   * (canal + visibilidade do tópico/comentário).
   */
  async resolve(actor: Actor, attachmentId: string): Promise<ResolvedAttachment> {
    const context = requireHubGeneralActor(actor)
    const a = await this.attachments.findById(attachmentId, context)
    if (!a) throw new AttachmentNotFoundError()
    if (a.status === 'pending_upload') {
      if (!a.ownerSubject || !sameHubSubject(a.ownerSubject, hubSubjectSnapshot(context)))
        throw new AttachmentNotFoundError()
    } else {
      await this.assertCanSeeParent(actor, a)
    }
    context.assertCurrent()
    return {
      ...this.toResolved(a),
      checkedAt: new Date(context.observedAt).toISOString(),
      validUntil: context.validUntil,
    }
  }

  /**
   * Leitura privada para investigação da moderação. Não reutiliza a política do
   * aluno: conteúdo oculto/rejeitado precisa continuar inspecionável pela equipe.
   */
  async resolveForModeration(actor: Actor, attachmentId: string): Promise<ResolvedAttachment> {
    const context = requireHubGeneralActor(actor)
    if (!actor.privileged) throw new AccessDeniedError('Apenas a equipe pode moderar anexos')
    const attachment = await this.attachments.findById(attachmentId, context)
    if (!attachment) throw new AttachmentNotFoundError()
    if (attachment.status === 'pending_upload') {
      if (
        !attachment.ownerSubject ||
        !sameHubSubject(attachment.ownerSubject, hubSubjectSnapshot(context))
      )
        throw new AttachmentNotFoundError()
    } else {
      const comment = attachment.commentId
        ? await this.threads.findCommentById(attachment.commentId, context)
        : null
      const threadId = attachment.threadId ?? comment?.threadId
      const thread = threadId ? await this.threads.findThreadById(threadId, context) : null
      const channel = thread ? await this.read.findActiveChannelById(thread.channelId) : null
      const space = channel ? await this.read.findActiveSpaceById(channel.spaceId) : null
      if (!space) throw new AttachmentNotFoundError()
      if (space.institution) throw new HubInstitutionAuthorityUnavailableError()
    }
    context.assertCurrent()
    return {
      ...this.toResolved(attachment),
      checkedAt: new Date(context.observedAt).toISOString(),
      validUntil: context.validUntil,
    }
  }

  private toResolved(a: Attachment): Omit<ResolvedAttachment, 'checkedAt' | 'validUntil'> {
    return {
      id: a.id,
      storageRef: a.storageRef,
      mime: a.mime,
      kind: a.kind,
      originalName: a.originalName,
      sizeBytes: a.sizeBytes,
    }
  }

  /** Garante que o ator enxerga o tópico/comentário-pai do anexo `ready`. */
  private async assertCanSeeParent(actor: Actor, a: Attachment): Promise<void> {
    // Resolve o threadId (direto ou via comentário) e a visibilidade do comentário.
    let threadId = a.threadId
    let commentAuthorId: string | null = null
    if (!threadId && a.commentId) {
      const comment = await this.threads.findCommentById(a.commentId, requireHubGeneralActor(actor))
      if (!comment) throw new AttachmentNotFoundError()
      // Mesma régua da leitura de conteúdo: oculto/apagado/recusado some até para
      // o autor (só `pending` o autor/staff ainda enxerga).
      const commentVisible =
        comment.status === 'visible' ||
        (comment.status === 'pending' && (ownsGeneralContent(actor, comment) || actor.privileged))
      if (!commentVisible) throw new AttachmentNotFoundError()
      threadId = comment.threadId
      commentAuthorId = comment.authorId
    }
    if (!threadId) throw new AttachmentNotFoundError()

    const thread = await this.threads.findThreadById(threadId, requireHubGeneralActor(actor))
    if (!thread) throw new AttachmentNotFoundError()
    const threadVisible =
      thread.status === 'visible' ||
      (thread.status === 'pending' && (ownsGeneralContent(actor, thread) || actor.privileged))
    if (!threadVisible) throw new AttachmentNotFoundError()

    const channel = await this.read.findActiveChannelById(thread.channelId)
    if (!channel) throw new AttachmentNotFoundError()
    const space = await this.read.findActiveSpaceById(channel.spaceId)
    if (!space) throw new AttachmentNotFoundError()
    if (!(await this.access.canAccessChannel(actor, space, channel))) throw new AccessDeniedError()
    if (!(await this.access.threadInAudience(actor, space, thread)))
      throw new AttachmentNotFoundError()
    // Clínica (lote 17): o anexo de quem deixou de participar some junto com o conteúdo.
    for (const authorId of [thread.authorId, commentAuthorId])
      if (authorId && !(await this.access.isAuthorVisible(actor, space, authorId)))
        throw new AttachmentNotFoundError()
  }
}
