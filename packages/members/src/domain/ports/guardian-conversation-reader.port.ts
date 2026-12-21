import type { LearningConversationCursor } from '../conversations/learning-conversation'
import type { GuardianActionAuthorization } from '../guardians/guardian-action-authorization'
import type { HelpRequestRecord } from '../support-routing/support-route'
import type {
  LearningConversationRepository,
  LearningConversationView,
} from './learning-conversation-repository.port'
import type { HelpRouteRecord } from './support-routing.port'

export type GuardianConversationHeader = Pick<
  LearningConversationView,
  'id' | 'title' | 'contextType' | 'workflowStatus' | 'lastMessageAt' | 'createdAt'
> & {
  /** Mesa da família, lote 6: lidos junto do cabeçalho (ausentes = leitor antigo). */
  readonly lastMessageSequence?: number
  readonly lastMessagePreview?: string | null
  readonly lastMessageRole?: 'teacher' | 'student' | null
  readonly courseTitle?: string | null
  readonly lessonId?: string | null
  readonly lessonLabel?: string | null
  /** Alguma mensagem da equipe (`teacher`) na conversa: o pedido já não pode ser cancelado. */
  readonly teamReplied?: boolean
}
export interface GuardianConversationReader {
  list(
    authority: GuardianActionAuthorization,
    page: number,
  ): Promise<{
    conversations: GuardianConversationHeader[]
    routes: Map<string, HelpRouteRecord>
    hasMore: boolean
  }>
  read(
    authority: GuardianActionAuthorization,
    id: string,
    before?: LearningConversationCursor,
  ): Promise<{
    conversation: GuardianConversationHeader
    route: HelpRouteRecord | null
    messages: Awaited<ReturnType<LearningConversationRepository['read']>>['messages']
    nextCursor: LearningConversationCursor | null
  }>
  requests(authority: GuardianActionAuthorization): Promise<HelpRequestRecord[]>
}
