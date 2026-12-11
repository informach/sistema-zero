import {
  ProfileMergeReplySchema,
  type ProfileMergeView,
} from '@sistemazero/core/profile-merge/contracts'
import type { ApiError } from '@sistemazero/member-shell/lib/api'

export function readMergeReply(
  body: unknown,
  expected?: Pick<ProfileMergeView, 'source' | 'target'> & { runId?: string },
): ProfileMergeView {
  const parsed = ProfileMergeReplySchema.safeParse(body)
  if (
    !parsed.success ||
    (expected &&
      ((expected.runId !== undefined && parsed.data.merge.runId !== expected.runId) ||
        parsed.data.merge.source.profileId !== expected.source.profileId ||
        parsed.data.merge.target.profileId !== expected.target.profileId))
  )
    throw {
      status: 502,
      code: 'INVALID_RESPONSE',
      message: 'A resposta da junção não confere. Confira o estado atual antes de continuar.',
    } satisfies ApiError
  return parsed.data.merge
}

export function profileMergeFailure(cause: unknown): ApiError {
  if (
    typeof cause === 'object' &&
    cause !== null &&
    'status' in cause &&
    typeof cause.status === 'number' &&
    'code' in cause &&
    typeof cause.code === 'string' &&
    'message' in cause &&
    typeof cause.message === 'string'
  )
    return { status: cause.status, code: cause.code, message: cause.message }
  return {
    status: 0,
    code: 'NETWORK_ERROR',
    message: 'Não foi possível conectar. Confira a internet e tente de novo.',
  }
}
