import type { LearningExecutionActor } from './learning-lesson-authorization'

/** Only the management app requests content preview. Family and child profiles study normally. */
export function isStaffLearningPreviewActor(
  actor: Pick<LearningExecutionActor, 'privileged' | 'regularSessionId' | 'contentPreview'>,
) {
  return actor.regularSessionId !== undefined && actor.contentPreview === true
}
