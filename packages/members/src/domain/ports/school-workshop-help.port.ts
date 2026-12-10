import type {
  LearningConversationCursor,
  StaffConversationReply,
} from '../conversations/learning-conversation'
import type { TeacherMessageRecord } from './teacher-thread-repository.port'

/** E-7: a conversa de ajuda de uma oficina, como a educadora da escola a vê. */
export interface SchoolWorkshopHelpConversationRecord {
  id: string
  profileId: string
  occurrenceId: string
  title: string
  workflowStatus: string
  lastMessageAt: Date
  createdAt: Date
  /** Há recado da criança depois do último que esta educadora leu. */
  unread: boolean
}

/**
 * As conversas `workshop_occurrence` das crianças, para a educadora da escola. Só guarda e lê:
 * quem pode ver cada encontro é decidido antes (`LiveService.schoolHelpCohorts`).
 */
export interface SchoolWorkshopHelpConversations {
  /** As conversas destes encontros, as mais recentes primeiro (até 50). */
  list(
    occurrenceIds: readonly string[],
    educatorId: string,
  ): Promise<SchoolWorkshopHelpConversationRecord[]>
  /** Onde a conversa nasceu (só as de oficina), sem trava. */
  origin(conversationId: string): Promise<{ occurrenceId: string; profileId: string } | null>
  read(
    conversationId: string,
    educatorId: string,
    before?: LearningConversationCursor,
  ): Promise<{
    conversation: SchoolWorkshopHelpConversationRecord
    messages: TeacherMessageRecord[]
    nextCursor: LearningConversationCursor | null
  }>
  reply(
    educatorId: string,
    command: StaffConversationReply,
  ): Promise<{ conversationId: string; messageId: string; createdAt: string; state: string }>
  markRead(conversationId: string, educatorId: string): Promise<void>
}
