import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { isSchoolLearningStorageContext } from './school-learning-storage-context'

/**
 * C2b (Sistema Zero Escola): who the Studio lesson editor keys its local project with
 * (`lessonStudioProjectId(blockId, viewer)`), as the server must compare it.
 *
 * - the adult account and the child of the family: the subject (the account or the profile), as
 *   always;
 * - the school badge: the badge SESSION. The tablet page never receives the profile (C2), so the
 *   player keys the local draft by the session it was opened with. The session comes from the
 *   current Auth source of this request, never from the browser.
 *
 * Only the project identity changes. The subject that owns facts, files and bindings is still the
 * profile.
 */
export function lessonProjectViewerId(context: LearningStorageContext): string {
  if (context.kind === 'adult_account') return context.accountId
  if (isSchoolLearningStorageContext(context)) return context.scope.request.sessionId
  return context.scope.identity.profileId
}
