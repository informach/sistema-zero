import {
  AdultRemovalAdminPreflightSchema,
  AdultRemovalAdminRecoverySchema,
  AdultRemovalAdminStatusSchema,
  type AdultRemovalExecutionState,
} from '@sistemazero/core/account-removal/admin'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import { z } from 'zod'
import type { AdultRemovalCaseService } from '../../../application/internal/adult-removal-case.service'
import type { AdultRemovalOperationService } from '../../../application/internal/adult-removal-operation.service'
import type { ReadAdultRemovalPreflightService } from '../../../application/internal/read-adult-removal-preflight.service'
import type { ReadAdultRemovalRecoveryService } from '../../../application/internal/read-adult-removal-recovery.service'
import { AdultRemovalPausedError } from '../../../domain/user/adult-removal-case.errors'
import type { DrizzleAdultRemovalFinalizationRepository } from '../../../infrastructure/persistence/drizzle/adult-removal-finalization.repository'
import { requireInternalToken } from '../internal-auth'

type Headers = Record<string, string | undefined>
const Uuid = t.String({ format: 'uuid' })
const Reason = z.string().trim().min(20).max(2000)
const Sha = z.string().regex(/^[0-9a-f]{64}$/)
// Corpos estritos (zod): campo a mais é 400, nunca descartado em silêncio.
const PreflightBody = z.strictObject({ accountId: IdentityUuidSchema })
const CaseBody = z.strictObject({
  caseId: IdentityUuidSchema,
  accountId: IdentityUuidSchema,
  expectedAccountVersion: z.number().int().min(0).max(2_147_483_647),
  expectedAccountCreatedAt: z.string().max(40),
  reason: Reason,
})
const CancelBody = z.strictObject({ expectedScopeHash: Sha, reason: Reason })
const ConfirmBody = z.strictObject({
  operationId: IdentityUuidSchema,
  caseId: IdentityUuidSchema,
  accountId: IdentityUuidSchema,
  expectedCaptureHash: Sha,
  expectedScopeHash: Sha,
  reason: Reason,
})

/** Só a sessão própria regular da equipe; suporte, perfil, Kids e computador ficam de fora. */
function ownRegularActor(headers: Headers) {
  if (
    [
      'x-auth-impersonator-id',
      'x-auth-kids-context',
      'x-auth-kids-session-id',
      'x-auth-desktop-device-id',
      'x-auth-account-id',
    ].some((key) => headers[key] !== undefined)
  )
    throw new ForbiddenError('Use uma sessão própria regular da equipe.')
  const user = IdentityUuidSchema.safeParse(headers['x-auth-user-id']),
    sid = IdentityUuidSchema.safeParse(headers[REGULAR_SESSION_HEADER])
  if (!user.success || !sid.success)
    throw new UnauthorizedError('Entre novamente com a sua conta da equipe.')
  return { userId: user.data, sessionId: sid.data }
}

/**
 * Remoção adulta V2 no painel (P1-02/A6). O Gateway restringe a superadmin e injeta a sessão
 * regular; os repositórios repetem papel, sessão e janela na transação. Nada aqui apaga dados: a
 * confirmação só cerca a conta, e o worker do Auth executa os pares e a finalização. Com a execução
 * pausada, a confirmação é recusada (`ADULT_REMOVAL_PAUSED`), para não bloquear conta sem execução.
 */
export function adultRemovalAdminRoutes(deps: {
  preflight: ReadAdultRemovalPreflightService
  recovery: ReadAdultRemovalRecoveryService
  cases: AdultRemovalCaseService
  operations: AdultRemovalOperationService
  finalizations: Pick<DrizzleAdultRemovalFinalizationRepository, 'read'>
  executionState: AdultRemovalExecutionState
  internalToken: string | undefined
}) {
  return new Elysia({ prefix: '/auth/admin/adult-removal' })
    .onTransform(({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      requireInternalToken(headers, deps.internalToken)
    })
    .get(
      '/targets/:id/recovery',
      async ({ headers, params, query }) =>
        AdultRemovalAdminRecoverySchema.parse({
          operatorId: ownRegularActor(headers).userId,
          target: { kind: 'adult_account', accountId: params.id },
          executionState: deps.executionState,
          result: await deps.recovery.execute({
            actor: ownRegularActor(headers),
            target: { kind: 'adult_account', accountId: params.id },
            cursor: query.cursor ?? null,
            limit: query.limit ?? 20,
          }),
        }),
      {
        params: t.Object({ id: Uuid }),
        query: z.strictObject({
          cursor: IdentityUuidSchema.optional(),
          limit: z.coerce.number().int().min(1).max(50).optional(),
        }),
      },
    )
    .post(
      '/preflight',
      async ({ headers, body }) =>
        AdultRemovalAdminPreflightSchema.parse({
          executionState: deps.executionState,
          preflight: await deps.preflight.execute({
            purpose: 'adult_removal_preflight',
            actor: ownRegularActor(headers),
            target: { kind: 'adult_account', accountId: body.accountId },
            limit: 100,
            cursors: {
              profiles: null,
              guardianships: null,
              financialFamilies: null,
              memberships: null,
              adultInstitutionLinks: null,
            },
          }),
        }),
      { body: PreflightBody },
    )
    .post(
      '/cases',
      ({ headers, body }) =>
        deps.cases.capture({
          actor: ownRegularActor(headers),
          command: {
            id: body.caseId,
            target: { kind: 'adult_account', accountId: body.accountId },
            expectedAccountVersion: body.expectedAccountVersion,
            expectedAccountCreatedAt: body.expectedAccountCreatedAt,
            reason: body.reason,
          },
        }),
      { body: CaseBody },
    )
    .get(
      '/cases/:id',
      ({ headers, params }) =>
        deps.cases.read({ actor: ownRegularActor(headers), caseId: params.id }),
      { params: t.Object({ id: Uuid }) },
    )
    .post(
      '/cases/:id/cancel',
      ({ headers, params, body }) =>
        deps.cases.cancel({
          actor: ownRegularActor(headers),
          command: {
            caseId: params.id,
            expectedScopeHash: body.expectedScopeHash,
            reason: body.reason,
          },
        }),
      {
        params: t.Object({ id: Uuid }),
        body: CancelBody,
      },
    )
    .post(
      '/operations',
      ({ headers, body }) => {
        const actor = ownRegularActor(headers)
        // Com a execução desligada, a confirmação só bloquearia a conta e deixaria a operação
        // parada para sempre: recusa antes de tocar em qualquer dado.
        if (deps.executionState !== 'enabled') throw new AdultRemovalPausedError()
        return deps.operations.confirm({
          actor,
          command: {
            operationId: body.operationId,
            caseId: body.caseId,
            target: { kind: 'adult_account', accountId: body.accountId },
            expectedCaptureHash: body.expectedCaptureHash,
            expectedScopeHash: body.expectedScopeHash,
            reason: body.reason,
          },
        })
      },
      { body: ConfirmBody },
    )
    .get(
      '/operations/:id',
      async ({ headers, params }) => {
        const operation = await deps.operations.read({
          actor: ownRegularActor(headers),
          operationId: params.id,
        })
        return AdultRemovalAdminStatusSchema.parse({
          operation,
          finalization: await deps.finalizations.read(params.id),
          executionState: deps.executionState,
        })
      },
      { params: t.Object({ id: Uuid }) },
    )
}
