/**
 * Views da COMUNIDADE (fórum — @sistemazero/hub) consumidas pelo painel. Espelham
 * as views admin do hub (`application/mappers/{admin-views,moderation-views}.ts`).
 */

import type { WallRemovedBy } from '@sistemazero/core/institutions'
import type { LearningSubject } from '@sistemazero/core/learning-identity'

export type HubAudience = 'adult' | 'kids'
export type HubSpaceStatus = 'active' | 'archived'
export type HubVisibility = 'public' | 'course_gated' | 'community_gated' | 'role_gated'
export type HubPostingPolicy = 'members' | 'staff_only'
export type HubModeratableTarget = 'thread' | 'comment'
export type HubReportStatus = 'open' | 'resolved' | 'dismissed'
export type HubMuteBanKind = 'mute' | 'ban'
export type HubContentStatus = 'pending' | 'visible' | 'hidden' | 'deleted' | 'rejected'
export type HubAttachmentKind = 'image' | 'pdf' | 'document' | 'audio' | 'video'

export interface HubAttachmentView {
  id: string
  kind: HubAttachmentKind
  mime: string
  sizeBytes: number
  width: number | null
  height: number | null
  durationSeconds: number | null
  originalName: string
}

export interface HubResolvedAttachment {
  id: string
  storageRef: string
  mime: string
  kind: HubAttachmentKind
  originalName: string
  sizeBytes: number
  checkedAt: string
  validUntil: string
}

export interface HubModerationIdentity {
  /** Nome da própria conta adulta; não representa guarda ou vínculo financeiro. */
  accountName: string | null
  accountEmail: string | null
  /** Nome atual do perfil da criança, quando houver. */
  childName: string | null
}

export interface HubModerationExcerptView {
  authorKind: 'adult_account' | 'learner_profile' | 'unknown'
  id: string
  authorId: string
  authorAccountId: string | null
  authorDisplayName: string | null
  title: string | null
  body: string
  createdAt: string
  attachments: HubAttachmentView[]
  authorIdentity?: HubModerationIdentity
}

export interface HubModerationContextView {
  spaceName: string
  spaceAudience: HubAudience
  channelName: string
  thread: HubModerationExcerptView | null
  replyTo: HubModerationExcerptView | null
}

export interface HubAccessConfig {
  visibility: HubVisibility
  courses: string[]
  /** Chaves de comunidade quando `visibility = 'community_gated'`. */
  communities?: string[]
  roles: string[]
}

export interface HubSpaceView {
  id: string
  version: number
  slug: string
  name: string
  description: string | null
  iconUrl: string | null
  audience: HubAudience
  accessConfig: HubAccessConfig
  requiresApproval: boolean
  /** Aparece BLOQUEADO no menu sem acesso (vitrine), em vez de sumir. */
  teaserWhenLocked: boolean
  sortOrder: number
  status: HubSpaceStatus
  createdAt: string
  updatedAt: string
}

export interface HubChannelView {
  id: string
  version: number
  spaceId: string
  slug: string
  name: string
  topic: string | null
  /** `null` = herda o accessConfig do servidor. */
  accessConfig: HubAccessConfig | null
  postingPolicy: HubPostingPolicy
  /** `null` = herda o requiresApproval do servidor. */
  requiresApproval: boolean | null
  sortOrder: number
  status: HubSpaceStatus
  createdAt: string
  updatedAt: string
}

export interface HubSpaceTreeView extends HubSpaceView {
  channels: HubChannelView[]
}

export interface HubPendingItemView {
  authorKind: 'adult_account' | 'learner_profile' | 'unknown'
  type: HubModeratableTarget
  id: string
  spaceId: string
  channelId: string
  threadId: string | null
  authorId: string
  authorAccountId: string | null
  authorDisplayName: string | null
  title: string | null
  body: string
  createdAt: string
  attachments: HubAttachmentView[]
  context: HubModerationContextView
  authorIdentity?: HubModerationIdentity
}

export interface HubReportedContentView extends HubPendingItemView {
  status: HubContentStatus
}

export interface HubReportView {
  reporterKind: 'adult_account' | 'learner_profile' | 'unknown'
  id: string
  targetType: HubModeratableTarget
  targetId: string
  spaceId: string
  /** `unknown` = denúncia legada cujo servidor já não existe. */
  spaceAudience: 'adult' | 'kids' | 'unknown'
  reporterId: string
  reporterAccountId: string | null
  reporterDisplayName: string | null
  reason: string
  status: HubReportStatus
  resolvedBy: string | null
  resolvedAt: string | null
  createdAt: string
  content: HubReportedContentView | null
  reporterIdentity?: HubModerationIdentity
}

/** Pedido de revisão de quem teve a publicação tirada do ar (Famílias e Escolas, lote 7). */
export interface HubAppealView {
  authorKind: 'adult_account' | 'learner_profile' | 'unknown'
  id: string
  targetType: HubModeratableTarget
  targetId: string
  spaceId: string
  audience: 'adult' | 'kids'
  authorId: string
  authorAccountId: string | null
  authorDisplayName: string | null
  message: string
  status: 'open' | 'accepted' | 'denied'
  resolvedAt: string | null
  resolutionNote: string | null
  createdAt: string
  moderationReason: string | null
  moderatedAt: string | null
  /**
   * Quem tirou do ar (Famílias e Escolas, lote 17): a equipe ou o tipo da instituição dona do mural.
   * Ausente = hub antigo, que não diz (a tela não mostra a linha).
   */
  removedBy?: WallRemovedBy
  content: {
    status: string
    title: string | null
    body: string
    spaceName: string
    channelName: string
  } | null
}

export interface HubMuteBanView {
  subject: LearningSubject | null
  id: string
  userId: string
  spaceId: string
  channelId: string | null
  kind: HubMuteBanKind
  expiresAt: string | null
  reason: string | null
  createdBy: string
  createdAt: string
}
