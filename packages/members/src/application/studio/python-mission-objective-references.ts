import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import type { SectionPythonProjectCheck } from '@sistemazero/core/learning'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { z } from 'zod'
import { pythonCheckOwnerSha256 } from '../../domain/studio/python-check-owner'
import { capturePythonObjectiveReferences } from './python-objective-references'

/** The authenticated service request owns immutable publisher snapshots. This is
 * not a browser permission or proof of current player access: the game server
 * must revalidate availability before persisting the result/reward. */
export interface StudioObjectiveRequestAuthority {
  readonly signal: AbortSignal
  assertCurrent(signal: AbortSignal): Promise<void>
}

const contextSchema = z.strictObject({
  kind: z.enum(['authoring', 'mission']),
  id: z.string().min(1).max(256),
  revision: z.number().int().nonnegative(),
})

export async function captureMissionPythonObjectiveReferences(input: {
  userId: string
  accountId: string | null
  context: z.infer<typeof contextSchema>
  initial: unknown
  solution: unknown
  checks: readonly SectionPythonProjectCheck[]
  authority: StudioObjectiveRequestAuthority
}) {
  const { userId, accountId, authority } = input
  pythonCheckOwnerSha256({ userId, accountId })
  const context = contextSchema.parse(copyStudioProjectJson(input.context))
  const initial = copyStudioProjectJson(input.initial)
  const solution = copyStudioProjectJson(input.solution)
  const checks = copyStudioProjectJson(input.checks)
  const authorize = authority.assertCurrent.bind(authority)
  const signal = authority.signal
  const assertCurrent = async (signal: AbortSignal) => {
    signal.throwIfAborted()
    authority.signal.throwIfAborted()
    await awaitWithSignal(() => authorize(signal), signal)
    signal.throwIfAborted()
    authority.signal.throwIfAborted()
  }
  const revision = await sha256Hex(canonicalJson({ version: 1, context, checks }))
  const lease = capturePythonObjectiveReferences({
    userId,
    accountId,
    identity: {
      version: 1,
      kind: context.kind,
      id: `arquipelago/${context.id}/${context.revision}`,
      revision,
    },
    initial,
    solution,
    assertCurrent,
  })
  await lease.assertCurrent(signal)
  return lease
}
