import 'server-only'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import type { SchoolLearningScopeRequest } from '@sistemazero/core/learning-identity'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import type { StudioPythonAnalysisAuthorization } from '@sistemazero/core/studio/python-language-authorization'
import { StudioContextualRuntimeDecisionSchema } from '@sistemazero/core/studio/runtime-authorization'

/** Shared acknowledgement check for native analysis and read-only Python assistance.
 * It consumes a fresh Members response, never a browser-supplied approval.
 *
 * C2b: the school badge has no account (`accountId: null`). Its decision must carry exactly the
 * school actor of the current badge session (profile, school and session), and the lesson project
 * must be the one the tablet editor keys by that session (`lessonProjectViewerId`). */
export async function validatePythonAnalysisDecision(
  raw: unknown,
  authorization: StudioPythonAnalysisAuthorization,
  actor:
    | { userId: string; accountId: string }
    | {
        userId: string
        accountId: null
        school: SchoolLearningScopeRequest
        lessonProjectViewerId: string
      },
  now = Date.now(),
) {
  const parsed = StudioContextualRuntimeDecisionSchema.safeParse(raw)
  if (!parsed.success) return null
  const decision = parsed.data
  const { context } = authorization
  const expectedContext =
    context.kind === 'live'
      ? (({ expectedWorkspaceRevision: _, ...lease }) => lease)(context)
      : context
  const school =
    actor.accountId === null
      ? canonicalJson(decision.actor) ===
          canonicalJson({ userId: actor.userId, accountId: null, school: actor.school }) &&
        context.kind === 'lesson' &&
        decision.projectId === lessonStudioProjectId(context.blockId, actor.lessonProjectViewerId)
      : true
  if (
    !school ||
    decision.actor.userId !== actor.userId ||
    decision.actor.accountId !== actor.accountId ||
    decision.operation !== 'analyze' ||
    decision.projectId !== authorization.subject.id ||
    decision.revision !== authorization.revision ||
    decision.subjectSha256 !== (await sha256Hex(canonicalJson(authorization.subject))) ||
    canonicalJson(decision.context) !== canonicalJson(expectedContext) ||
    canonicalJson(decision.runtime) !== canonicalJson(authorization.subject.runtime) ||
    (context.kind === 'live' &&
      (!('workspaceRevision' in decision) ||
        decision.workspaceRevision !== context.expectedWorkspaceRevision)) ||
    decision.releaseStatus === 'revoked' ||
    decision.expiresAt <= now ||
    decision.issuedAt > now + 5000 ||
    decision.expiresAt <= decision.issuedAt ||
    decision.expiresAt - decision.issuedAt > 30_000
  )
    return null
  return decision
}
