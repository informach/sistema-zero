import {
  LearnerRemovalReplySchema,
  type LearnerRemovalView,
  type RequestLearnerRemoval,
} from '@sistemazero/core/account-removal/learner-view'
import { apiGet, apiSend } from '@/lib/api'

export interface LearnerRemovalClient {
  read(signal: AbortSignal): Promise<LearnerRemovalView | null>
  request(command: RequestLearnerRemoval, signal: AbortSignal): Promise<LearnerRemovalView>
  cancel(operationId: string, signal: AbortSignal): Promise<LearnerRemovalView>
}

export function readRemovalReply(body: unknown, profileId: string) {
  const { removal } = LearnerRemovalReplySchema.parse(body)
  if (removal && removal.target.profileId !== profileId)
    throw new Error('Exclusão de outro perfil.')
  return removal
}
export function removalReceipt(
  body: unknown,
  profileId: string,
  operationId: string,
  expectedState?: 'cancelled',
) {
  const value = readRemovalReply(body, profileId)
  if (
    !value ||
    value.operationId !== operationId ||
    (expectedState && value.state !== expectedState)
  )
    throw new Error('Recibo fora da exclusão solicitada.')
  return value
}

export function parentLearnerRemovalClient(profileId: string): LearnerRemovalClient {
  const path = `/api/familia/children/${profileId}/exclusao`
  return {
    read: async (signal) =>
      readRemovalReply(await apiGet<unknown>(path, undefined, { signal }), profileId),
    request: async (command, signal) =>
      removalReceipt(
        await apiSend<unknown>(path, 'POST', command, undefined, { signal }),
        profileId,
        command.operationId,
      ),
    cancel: async (operationId, signal) =>
      removalReceipt(
        await apiSend<unknown>(`${path}/${operationId}/cancelar`, 'POST', undefined, undefined, {
          signal,
        }),
        profileId,
        operationId,
        'cancelled',
      ),
  }
}

export function removalFailure(cause: unknown): {
  message: string
  reauthenticate: boolean
  disabled?: boolean
} {
  const code = cause && typeof cause === 'object' && 'code' in cause ? cause.code : null
  const messages: Record<string, string> = {
    PARENT_REAUTH_REQUIRED: 'Confirme seu acesso antes de continuar.',
    SESSION_CHANGED: 'Sua sessão mudou. Reabra esta página na sua própria conta.',
    UNAUTHORIZED: 'Sua sessão terminou. Entre novamente na sua própria conta.',
    LEARNER_REMOVAL_SCHOOL_LINKED:
      'Este perfil está ligado a uma escola. Peça à escola que encerre o vínculo antes de pedir a exclusão.',
    LEARNER_REMOVAL_CONFLICT: 'A exclusão mudou. Confira o estado atual antes de continuar.',
    LEARNER_REMOVAL_PRINCIPAL_REQUIRED: 'Esta conta não pode confirmar a exclusão deste perfil.',
  }
  return {
    message:
      (typeof code === 'string' && Object.hasOwn(messages, code) ? messages[code] : undefined) ??
      'Não foi possível confirmar a operação. Confira o estado atual ou repita o mesmo pedido.',
    ...(code === 'LEARNER_REMOVAL_DISABLED' ? { disabled: true } : {}),
    reauthenticate: code === 'PARENT_REAUTH_REQUIRED',
  }
}
