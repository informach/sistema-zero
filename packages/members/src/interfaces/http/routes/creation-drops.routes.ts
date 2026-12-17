import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { CreationDropsService } from '../../../application/creations/creation-drops.service'
import type { ResolveLearnerExecutionService } from '../../../application/learning/resolve-learner-execution.service'
import {
  CreationDropSoDaCriancaError,
  GuardianCreationsUnavailableError,
} from '../../../domain/guardians/guardian-creations.errors'
import { assertInternalCaller, resolveAccountId, resolveUserId } from '../auth'
import { createLearningStorageRequest } from '../learning-storage-request'

/**
 * O perfil da criança na própria sessão (`x-auth-kids-context: student`): nem a conta adulta, nem o
 * suporte, nem o tablet da escola recebem os arquivos do responsável.
 */
function criancaDoEnvio(headers: Record<string, string | undefined>) {
  if (
    headers['x-auth-kids-context'] !== 'student' ||
    headers['x-auth-impersonator-id'] !== undefined ||
    headers['x-auth-impersonation-mode'] !== undefined
  )
    throw new CreationDropSoDaCriancaError()
  const profileId = resolveUserId(headers)
  if (profileId === resolveAccountId(headers)) throw new CreationDropSoDaCriancaError()
  return { profileId }
}

/**
 * "Trazer arquivo para a criança" (Criações, 16/12/2026), o lado da criança:
 * `GET /members/creation-drops?tool=pinta|molda` lê os arquivos que esperam (com a chave, só para o
 * BFF assinar) e `POST /members/creation-drops/:dropId/ack` confirma que a ferramenta importou.
 */
export function creationDropsRoutes(deps: {
  service: Pick<CreationDropsService, 'list' | 'ack'> | undefined
  learner?: Pick<ResolveLearnerExecutionService, 'resolve'>
  clock?: () => Date
  internalToken: string | undefined
}) {
  const servico = () => {
    if (!deps.service) throw new GuardianCreationsUnavailableError()
    return deps.service
  }
  const context = async (headers: Record<string, string | undefined>) => {
    const child = criancaDoEnvio(headers)
    if (!deps.learner) throw new GuardianCreationsUnavailableError()
    const scope = await createLearningStorageRequest({
      headers,
      internalToken: deps.internalToken,
      learner: deps.learner,
      clock: deps.clock,
    }).resolve()
    if (scope.kind !== 'learner_profile' || scope.scope.identity.profileId !== child.profileId)
      throw new CreationDropSoDaCriancaError()
    return scope
  }
  return new Elysia()
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .onTransform(({ headers }) => {
      if (!deps.internalToken?.trim())
        throw new UnauthorizedError('Origem interna não configurada.')
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
    })
    .get(
      '/members/creation-drops',
      async ({ headers, query }) => servico().list(await context(headers), query.tool),
      {
        query: t.Object(
          { tool: t.Union([t.Literal('pinta'), t.Literal('molda')]) },
          { additionalProperties: false },
        ),
      },
    )
    .post(
      '/members/creation-drops/:dropId/ack',
      async ({ headers, params }) => servico().ack(await context(headers), params.dropId),
      { params: t.Object({ dropId: t.String({ format: 'uuid' }) }) },
    )
}
