import { ForbiddenError } from '@sistemazero/core/http'
import {
  LearningDeliveryActorSchema,
  OWNED_LEARNING_PROFILE_HEADER,
} from '@sistemazero/core/learning-identity'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'

/** Claims verificados pelo Gateway; a fonte Auth ainda confere SID/lifecycle atuais. */
export function ownPersonaActor(headers: Record<string, string | undefined>) {
  const context = headers['x-auth-kids-context']
  if (
    headers['x-auth-impersonator-id'] ||
    headers['x-auth-impersonation-mode'] ||
    (context && context !== 'student')
  )
    throw new ForbiddenError('Use sua sessão própria para personalizar a persona.')
  const profile = context === 'student'
  const selectedProfile = headers[OWNED_LEARNING_PROFILE_HEADER]
  if (selectedProfile !== undefined && context)
    throw new ForbiddenError('A seleção do histórico exige a sessão regular do titular.')
  if (selectedProfile !== undefined && headers['x-auth-user-status'] !== 'active')
    throw new ForbiddenError('Conta inativa.')
  if (
    !profile &&
    headers['x-auth-account-id'] &&
    headers['x-auth-account-id'] !== headers['x-auth-user-id']
  )
    throw new ForbiddenError('A conta da sessão não corresponde à persona.')
  const result = LearningDeliveryActorSchema.safeParse(
    profile
      ? {
          kind: 'learner_profile',
          actor: {
            userId: headers['x-auth-account-id'],
            profileId: headers['x-auth-user-id'],
            sessionId: headers['x-auth-kids-session-id'],
          },
          sessionExpiresAt: headers[SESSION_EXPIRATION_HEADER],
        }
      : {
          kind: selectedProfile === undefined ? 'adult_account' : 'owned_learner_profile',
          accountId: headers['x-auth-user-id'],
          ...(selectedProfile === undefined ? {} : { profileId: selectedProfile }),
          sessionId: headers[REGULAR_SESSION_HEADER],
          sessionExpiresAt: headers[SESSION_EXPIRATION_HEADER],
        },
  )
  if (!result.success) throw new ForbiddenError('Atualize sua sessão para personalizar a persona.')
  return result.data
}

/**
 * Suporte na área da criança (09/12/2026): as LEITURAS do progresso da criança (pontos, missões,
 * avatar, casa, quarto e trilhas) aceitam também a sessão de suporte (`x-auth-kids-context:
 * support`, com o operador e fora do modo escrita). O ator é o da criança; quem confirma a sessão,
 * a guarda e a autorização `support_access` é o Auth, pela autoridade do serviço (o caso de
 * suporte atestado em `verifiedActor.supportCaseId`). Toda escrita continua em `ownPersonaActor`,
 * que recusa qualquer sessão de suporte, e a borda só deixa o suporte fazer GET.
 */
export function ownPersonaReadActor(headers: Record<string, string | undefined>) {
  if (
    headers['x-auth-kids-context'] !== 'support' ||
    headers[OWNED_LEARNING_PROFILE_HEADER] !== undefined
  )
    return ownPersonaActor(headers)
  if (
    !headers['x-auth-impersonator-id']?.trim() ||
    headers['x-auth-impersonation-mode'] === 'write'
  )
    throw new ForbiddenError('Esta sessão de suporte não permite esta ação.')
  const result = LearningDeliveryActorSchema.safeParse({
    kind: 'learner_profile',
    actor: {
      userId: headers['x-auth-account-id'],
      profileId: headers['x-auth-user-id'],
      sessionId: headers['x-auth-kids-session-id'],
    },
    sessionExpiresAt: headers[SESSION_EXPIRATION_HEADER],
  })
  if (!result.success) throw new ForbiddenError('Atualize sua sessão para ver esta área.')
  return result.data
}
