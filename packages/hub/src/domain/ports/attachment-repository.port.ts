import type { Attachment, AttachmentKind } from '../attachment/attachment'
import type { HubActorIdentityContext } from '../identity/hub-actor-identity'

export interface CreateAttachmentInput {
  context?: HubActorIdentityContext
  id: string
  ownerId: string
  kind: AttachmentKind
  storageRef: string
  mime: string
  sizeBytes: number
  originalName: string
  now: Date
}

export interface AttachmentRepository {
  /** Cria o metadado em `pending_upload` (o BFF já mintou o presigned PUT). */
  create(input: CreateAttachmentInput): Promise<Attachment>
  findById(id: string, context?: HubActorIdentityContext): Promise<Attachment | null>
  /** Anexos `pending_upload` do dono entre os ids dados (validação do vínculo). */
  findOwnedPending(
    ownerId: string,
    ids: string[],
    context?: HubActorIdentityContext,
  ): Promise<Attachment[]>
  /** Anexos `ready` por tópico (para montar a view). */
  listByThreadIds(
    threadIds: string[],
    context?: HubActorIdentityContext,
  ): Promise<Map<string, Attachment[]>>
  /** Anexos `ready` por comentário (para montar a view). */
  listByCommentIds(
    commentIds: string[],
    context?: HubActorIdentityContext,
  ): Promise<Map<string, Attachment[]>>
}
