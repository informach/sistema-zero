import type { StudioSchoolWallRuntimeContext } from '@sistemazero/core/studio/runtime-authorization'
import type { PythonProjectDocument } from '../core/editableProject'
import { createContextualRuntimeEnvironmentCore } from './contextEnvironmentCore'

/**
 * D2 (Sistema Zero Escola): a Python game on the school wall. The host sends only the wall post
 * (in its URL); its BFF re-confirms the viewer with the institutions service, reads and checks the
 * bytes of the approved version and asks Members for an execution-only decision. Editor
 * candidates are never uploaded. No code analysis, export, REPL or publication; every start asks
 * the BFF again, and the decision must name this viewer, this post and this version.
 */
export function createSchoolWallPythonRuntimeEnvironment(options: {
  project: PythonProjectDocument
  /** The page's own identity: the tablet session on the tablet, the staff user in the Escola app. */
  userId: string
  context: Omit<StudioSchoolWallRuntimeContext, 'kind'>
  signal: AbortSignal
  request(signal: AbortSignal): Promise<unknown>
  clock?: () => number
}) {
  const context = {
    kind: 'school-wall' as const,
    postId: options.context.postId,
    revision: options.context.revision,
    contentFingerprint: options.context.contentFingerprint,
  }
  // No analysis factories: the wall player never imports the code-analysis client.
  return createContextualRuntimeEnvironmentCore(
    {
      project: options.project,
      scope: { userId: options.userId, context },
      signal: options.signal,
      clock: options.clock,
      request: (_candidate, signal) => options.request(signal),
    },
    null,
  )
}
