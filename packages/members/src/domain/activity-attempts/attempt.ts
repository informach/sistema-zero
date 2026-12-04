import { createHash } from 'node:crypto'
import type { ActivityAttemptErrorCode } from '@sistemazero/core/activity-attempts'
import { DomainError } from '@sistemazero/core/errors'
import { deterministicSourceId } from '../gamification/source-id'

/**
 * P1-11: regras puras da tentativa no Members. A decisão de conclusão mora no Core
 * (`decideAttemptCompletion`); aqui ficam erros, ids determinísticos e o hash do pedido.
 */
export class ActivityAttemptError extends DomainError {
  constructor(
    readonly code: ActivityAttemptErrorCode,
    message: string,
  ) {
    super(message)
  }
}

export const attemptErrors = {
  notFound: () => new ActivityAttemptError('ATTEMPT_NOT_FOUND', 'Não encontramos esta atividade.'),
  originUnavailable: () =>
    new ActivityAttemptError(
      'ACTIVITY_ORIGIN_UNAVAILABLE',
      'Esta forma de começar a atividade ainda não está disponível.',
    ),
  notCurrent: () =>
    new ActivityAttemptError(
      'ACTIVITY_REVISION_NOT_CURRENT',
      'Esta atividade foi atualizada. Abra de novo para começar pela versão nova.',
    ),
  version: () =>
    new ActivityAttemptError(
      'ATTEMPT_VERSION_CONFLICT',
      'A atividade mudou em outra tela. Recarregue para continuar.',
    ),
  closed: () => new ActivityAttemptError('ATTEMPT_CLOSED', 'Esta tentativa já foi encerrada.'),
  operation: () =>
    new ActivityAttemptError(
      'ATTEMPT_OPERATION_CONFLICT',
      'Este pedido já foi feito com outro conteúdo.',
    ),
  projectConflict: () =>
    new ActivityAttemptError(
      'ATTEMPT_PROJECT_CONFLICT',
      'O projeto foi salvo em outra tela. Recarregue para continuar de onde parou.',
    ),
  projectMismatch: () =>
    new ActivityAttemptError(
      'ATTEMPT_PROJECT_MISMATCH',
      'Este não é o projeto salvo mais recente. Salve e confira de novo.',
    ),
  stepInvalid: () =>
    new ActivityAttemptError('ATTEMPT_STEP_INVALID', 'Esta etapa não existe nesta atividade.'),
  incomplete: () =>
    new ActivityAttemptError(
      'ATTEMPT_INCOMPLETE',
      'Ainda falta uma parte da atividade. Veja o que está marcado para fazer.',
    ),
  verificationUnavailable: () =>
    new ActivityAttemptError(
      'VERIFICATION_UNAVAILABLE',
      'Não conseguimos conferir agora. Seu projeto está salvo; tente de novo.',
    ),
  sharedNotFound: () =>
    new ActivityAttemptError('SHARED_SESSION_NOT_FOUND', 'Não encontramos esta dupla.'),
  sharedClosed: () =>
    new ActivityAttemptError('SHARED_SESSION_CLOSED', 'Esta dupla já foi encerrada.'),
  journeyNotFound: () =>
    new ActivityAttemptError('JOURNEY_NOT_FOUND', 'Não encontramos este curso.'),
}

// Namespaces FIXOS (sorteados uma vez; mudar quebraria o replay das operações já gravadas).
const ATTEMPT_NAMESPACE = 'a3f1c2d4-5b6e-4f70-8a91-b2c3d4e5f601'
const EVIDENCE_NAMESPACE = 'b4e2d3c5-6c7f-4081-9ba2-c3d4e5f60712'
const REVISION_NAMESPACE = 'c5d3e4f6-7d80-4192-8cb3-d4e5f6071823'
const SHARED_NAMESPACE = 'd6e4f507-8e91-42a3-9dc4-e5f607182934'
const JOURNEY_NAMESPACE = 'e7f50618-9fa2-43b4-8ed5-f60718293a45'
const PUBLICATION_NAMESPACE = 'f8061729-a0b3-44c5-9fe6-0718293a4b56'

export const attemptIdFor = (profileId: string, operationId: string) =>
  deterministicSourceId(ATTEMPT_NAMESPACE, `${profileId}:${operationId}`)
export const evidenceIdFor = (attemptId: string, operationId: string, part: string) =>
  deterministicSourceId(EVIDENCE_NAMESPACE, `${attemptId}:${operationId}:${part}`)
export const revisionRowIdFor = (ownerId: string, stepId: string, revision: number) =>
  deterministicSourceId(REVISION_NAMESPACE, `${ownerId}:${stepId}:${revision}`)
export const sharedSessionIdFor = (accountId: string, operationId: string) =>
  deterministicSourceId(SHARED_NAMESPACE, `${accountId}:${operationId}`)
export const journeyExecutionIdFor = (profileId: string, courseId: string, origin: string) =>
  deterministicSourceId(JOURNEY_NAMESPACE, `${profileId}:${courseId}:${origin}`)
export const coursePublicationRevisionIdFor = (courseId: string, manifestSha256: string) =>
  deterministicSourceId(PUBLICATION_NAMESPACE, `${courseId}:${manifestSha256}`)

/** JSON estável (chaves ordenadas) para o hash do pedido e do manifesto. */
export function stableJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, item]) => item !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(',')}}`
}

export const sha256Hex = (value: string | Uint8Array) =>
  createHash('sha256').update(value).digest('hex')

/** Hash do comando inteiro, com o alvo da rota: mesmo `operationId` com outro pedido é conflito. */
export const requestHashOf = (kind: string, target: string, command: unknown) =>
  sha256Hex(stableJson({ kind, target, command }))
