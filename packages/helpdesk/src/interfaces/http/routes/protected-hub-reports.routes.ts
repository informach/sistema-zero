import { DomainError } from '@sistemazero/core/errors'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { INSTITUTION_LINKS_HEADER } from '@sistemazero/core/institutions'
import {
  LearningDeliveryActorSchema,
  OWNED_LEARNING_PROFILE_HEADER,
} from '@sistemazero/core/learning-identity'
import {
  KIDS_IDENTITY_HEADERS,
  REGULAR_SESSION_HEADER,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import {
  ProtectedHubReportBodySchema,
  ProtectedHubReportCommandSchema,
  ProtectedHubTargetSchema,
} from '@sistemazero/helpdesk-contracts/protected-reports'
import { Elysia } from 'elysia'
import type { ProtectedHubReportService } from '../../../application/tickets/protected-hub-report.service'
import type { ProtectedHubCaller } from '../../../domain/ports/protected-hub-report.port'
import { ProtectedHubReportUnavailableError } from '../../../domain/protected-report-errors'
import { assertInternalCaller, resolveCustomer, resolveLearner } from '../auth'

function caller(headers: Record<string, string | undefined>): ProtectedHubCaller {
  if (headers['x-auth-impersonator-id'] || headers['x-auth-desktop-device-id'])
    throw new ForbiddenError('Use a própria sessão para enviar o relato.')
  const context = headers[KIDS_IDENTITY_HEADERS.context],
    expires = headers[SESSION_EXPIRATION_HEADER]
  const institutionClaims = headers[INSTITUTION_LINKS_HEADER] ?? ''
  const selected = headers[OWNED_LEARNING_PROFILE_HEADER]
  if (context && selected !== undefined)
    throw new ForbiddenError('Selecione o perfil na sua sessão regular própria.')
  if (context === 'student') {
    const r = resolveLearner(headers),
      actor = LearningDeliveryActorSchema.parse({
        kind: 'learner_profile',
        actor: {
          userId: headers['x-auth-account-id'],
          profileId: r.profileId,
          sessionId: headers[KIDS_IDENTITY_HEADERS.sessionId],
        },
        sessionExpiresAt: expires,
      })
    return { requester: { kind: 'learner_profile', id: r.profileId }, actor, institutionClaims }
  }
  if (context)
    throw new ForbiddenError('Use o canal protegido da área dos responsáveis para um relato geral.')
  const r = resolveCustomer(headers),
    actor = LearningDeliveryActorSchema.parse({
      kind: selected === undefined ? 'adult_account' : 'owned_learner_profile',
      accountId: r.accountId,
      ...(selected === undefined ? {} : { profileId: selected }),
      sessionId: headers[REGULAR_SESSION_HEADER],
      sessionExpiresAt: expires,
    })
  return {
    requester: { kind: 'adult_account', id: r.accountId, email: r.email, name: r.name },
    actor,
    institutionClaims,
  }
}

export function protectedHubReportsRoutes(deps: {
  service: Pick<ProtectedHubReportService, 'create'>
  internalToken: string | undefined
}) {
  const intake = async (headers: Record<string, string | undefined>, command: unknown) => {
    try {
      return await deps.service.create(caller(headers), command)
    } catch (error) {
      // O relato não acompanha exceções, headers ou provas até a telemetria geral.
      if (
        error instanceof DomainError ||
        error instanceof ForbiddenError ||
        error instanceof UnauthorizedError
      )
        throw error
      throw new ProtectedHubReportUnavailableError()
    }
  }
  return new Elysia()
    .onBeforeHandle(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .post(
      '/helpdesk/protected-hub-reports',
      async ({ headers, body, set }) => {
        set.status = 201
        return intake(headers, body)
      },
      { body: ProtectedHubReportCommandSchema.unwrap() },
    )
    .post(
      '/hub/threads/:id/report',
      async ({ headers, params, body, set }) => {
        set.status = 201
        return intake(headers, {
          ...body,
          target: { kind: 'thread', id: params.id },
        })
      },
      {
        body: ProtectedHubReportBodySchema.unwrap(),
        params: ProtectedHubTargetSchema.unwrap().pick({ id: true }),
      },
    )
    .post(
      '/hub/comments/:id/report',
      async ({ headers, params, body, set }) => {
        set.status = 201
        return intake(headers, {
          ...body,
          target: { kind: 'comment', id: params.id },
        })
      },
      {
        body: ProtectedHubReportBodySchema.unwrap(),
        params: ProtectedHubTargetSchema.unwrap().pick({ id: true }),
      },
    )
}
