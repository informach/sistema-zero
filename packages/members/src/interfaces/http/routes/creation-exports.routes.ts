import {
  EXPORTACAO_FERRAMENTAS,
  EXPORTACAO_FORMATOS,
  EXPORTACAO_ITEM_ID_PATTERN,
} from '@sistemazero/core/creations/exportacoes'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type { CreationExportsService } from '../../../application/creations/creation-exports.service'
import type { ResolveLearnerExecutionService } from '../../../application/learning/resolve-learner-execution.service'
import {
  ExportacaoSoDaCriancaError,
  ExportacoesIndisponiveisError,
} from '../../../domain/creations/creation-export.errors'
import { assertInternalCaller, resolveAccountId, resolveUserId } from '../auth'
import { createLearningStorageRequest } from '../learning-storage-request'

/**
 * O perfil da criança na própria sessão (`x-auth-kids-context: student`): nem a conta adulta, nem o
 * suporte, nem o tablet da escola registram imagens baixadas.
 */
export function criancaDaExportacao(headers: Record<string, string | undefined>) {
  if (
    headers['x-auth-kids-context'] !== 'student' ||
    headers['x-auth-impersonator-id'] !== undefined ||
    headers['x-auth-impersonation-mode'] !== undefined
  )
    throw new ExportacaoSoDaCriancaError()
  const profileId = resolveUserId(headers)
  if (profileId === resolveAccountId(headers)) throw new ExportacaoSoDaCriancaError()
  return { profileId }
}

const Ferramenta = t.Union(EXPORTACAO_FERRAMENTAS.map((ferramenta) => t.Literal(ferramenta)))
const ExportacaoBody = t.Object(
  {
    ferramenta: Ferramenta,
    itemId: t.String({ pattern: EXPORTACAO_ITEM_ID_PATTERN }),
    formato: t.Union(EXPORTACAO_FORMATOS.map((formato) => t.Literal(formato))),
  },
  { additionalProperties: false },
)

/**
 * As imagens exportadas das criações (o Meu acervo do Construtor, proposta visual de 11/12/2026):
 * `POST /members/creation-exports` guarda que a criança baixou a imagem de um desenho, e
 * `GET /members/creation-exports?ferramenta=pinta` lê as mais recentes numa consulta só.
 */
export function creationExportsRoutes(deps: {
  service: Pick<CreationExportsService, 'registrar' | 'listar'> | undefined
  learner?: Pick<ResolveLearnerExecutionService, 'resolve'>
  clock?: () => Date
  internalToken: string | undefined
}) {
  const servico = () => {
    if (!deps.service) throw new ExportacoesIndisponiveisError()
    return deps.service
  }
  const context = async (headers: Record<string, string | undefined>) => {
    const child = criancaDaExportacao(headers)
    if (!deps.learner) throw new ExportacoesIndisponiveisError()
    const scope = await createLearningStorageRequest({
      headers,
      internalToken: deps.internalToken,
      learner: deps.learner,
      clock: deps.clock,
    }).resolve()
    if (scope.kind !== 'learner_profile' || scope.scope.identity.profileId !== child.profileId)
      throw new ExportacaoSoDaCriancaError()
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
      '/members/creation-exports',
      async ({ headers, query }) => servico().listar(await context(headers), query.ferramenta),
      { query: t.Object({ ferramenta: Ferramenta }, { additionalProperties: false }) },
    )
    .post(
      '/members/creation-exports',
      async ({ headers, body }) => servico().registrar(await context(headers), body),
      { body: ExportacaoBody },
    )
}
