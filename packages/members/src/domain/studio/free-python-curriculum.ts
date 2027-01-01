import {
  isPythonCourseBlock,
  opensPythonCreation,
  pythonCourseBlockClosure,
  pythonCourseExtensionsForBlocks,
  removePythonCourseBlocks,
} from '@sistemazero/studio/python-course-unlocks'

/** A Multiplayer block earned in a lesson or a library does not open free Python creation (MP-30). */
export function hasPythonCourseAccess(earned: readonly string[] | null) {
  return earned === null || earned.some(opensPythonCreation)
}

/** The host approval is a ceiling; staff preview and the administrative Family session use its full curriculum. */
export function freePythonCurriculum(
  approvedBlockIds: readonly string[],
  releaseExtensionIds: readonly string[],
  earned: readonly string[] | null,
) {
  const earnedIds = earned === null ? null : new Set(earned)
  const candidates = approvedBlockIds.filter(
    (id) => isPythonCourseBlock(id) && (earnedIds === null || earnedIds.has(id)),
  )
  // An optional, incomplete entry must not invalidate every other approved block.
  // Remove its consumers; never fill missing companions from unearned/unapproved IDs.
  const available = new Set(candidates)
  const missing = pythonCourseBlockClosure(candidates).filter((id) => !available.has(id))
  const complete = missing.length
    ? new Set(removePythonCourseBlocks(candidates, missing))
    : available
  const blockIds = candidates.filter((id) => complete.has(id))
  const owners = new Set(pythonCourseExtensionsForBlocks(earned ?? []))
  return {
    blockIds,
    grantedExtensionIds: releaseExtensionIds.filter((id) => earnedIds === null || owners.has(id)),
  }
}
