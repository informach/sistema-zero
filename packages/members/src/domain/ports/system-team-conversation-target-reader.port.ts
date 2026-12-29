import type { ResolvedStaffConversationAuthorization } from '@sistemazero/core/staff'
import type { StaffConversationTarget } from '../conversations/learning-conversation'

/** Existing global-team attendance only. A storage scope never creates a new attendance grant. */
export interface SystemTeamConversationTargetReader {
  bySubmission(
    authority: ResolvedStaffConversationAuthorization,
    input: { userId: string; blockId: string },
  ): Promise<{
    target: StaffConversationTarget
    metadata: { courseId: string | null; lessonId: string | null; title: string | null }
  }>
  byId(
    authority: ResolvedStaffConversationAuthorization,
    conversationId: string,
  ): Promise<StaffConversationTarget>
  byContext(
    authority: ResolvedStaffConversationAuthorization,
    input: {
      subject: StaffConversationTarget['subject']
      contextType: 'studio_submission' | 'mural_publication'
      contextRef: string
    },
  ): Promise<{ id: string; target: StaffConversationTarget } | null>
}
