import {
  GuardianCoverageRequestSchema,
  LearnerAccessDecisionRequestSchema,
} from '@sistemazero/core/access-rights'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { GuardianCoverageService } from '../../../application/access-rights/guardian-coverage.service'
import type { LearnerAccessService } from '../../../application/access-rights/learner-access.service'
import {
  RecordWorkStartSchema,
  type WorkContinuityService,
} from '../../../application/access-rights/work-continuity.service'
import {
  AccessSourceCommandSchema,
  AllocateAccessProfileSchema,
  ReleaseAccessProfileSchema,
} from '../../../domain/access-rights/source-command'
import type { AccessRightsRepository } from '../../../domain/ports/access-rights-repository.port'
import { assertInternalCaller } from '../auth'

/**
 * Fronteira privada S2S dos direitos (P1-03): produtores de fonte (P1-05 compra, P1-09 bolsa,
 * P1-16 ingresso), donos de conteúdo e serviços que perguntam pela sessão de estudo. Sem rota no
 * Gateway; token próprio; nenhum cabeçalho de identidade do navegador é aceito.
 */
export function accessRightsInternalRoutes(deps: {
  learner: Pick<LearnerAccessService, 'decide'>
  guardianCoverage: Pick<GuardianCoverageService, 'coverage'>
  continuity: Pick<WorkContinuityService, 'recordStart'>
  rights: Pick<AccessRightsRepository, 'applySource' | 'allocate' | 'release'>
  clock: () => Date
  token: string | undefined
}) {
  return new Elysia({ prefix: '/members/internal/access' })
    .onTransform(({ headers }) => {
      if (!deps.token) throw new UnauthorizedError('Direitos internos não configurados.')
      assertInternalCaller(headers['x-access-rights-token'], deps.token)
      if (headers.authorization || Object.keys(headers).some((name) => name.startsWith('x-auth-')))
        throw new UnauthorizedError('Use o contexto interno dos direitos.')
    })
    .onAfterHandle(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .post('/decisions', ({ body }) => deps.learner.decide(body), {
      body: LearnerAccessDecisionRequestSchema.unwrap(),
    })
    .post('/guardian-coverage', ({ body }) => deps.guardianCoverage.coverage(body), {
      body: GuardianCoverageRequestSchema.unwrap(),
    })
    .post('/sources', ({ body }) => deps.rights.applySource(body, deps.clock()), {
      body: AccessSourceCommandSchema,
    })
    .post('/allocations', ({ body }) => deps.rights.allocate(body, deps.clock()), {
      body: AllocateAccessProfileSchema,
    })
    .post('/allocations/release', ({ body }) => deps.rights.release(body, deps.clock()), {
      body: ReleaseAccessProfileSchema,
    })
    .post(
      '/work-starts',
      async ({ body }) => ({ workStarts: await deps.continuity.recordStart(body) }),
      { body: RecordWorkStartSchema },
    )
}
