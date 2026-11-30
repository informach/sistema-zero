import { Elysia, t } from 'elysia'
import type { InstitutionLinksService } from '../../../application/institution-links/institution-links.service'
import { CheckInstitutionLinkQuery } from '../dtos'
import { requireInternalToken } from '../internal-auth'

/**
 * Protocolo S2S do consumidor institutions: fonte/versão/estado, sem mutação por ID agregado.
 * Preparar não gera claim; ativar exige confirmação canônica e encerrar conserva tombstone.
 * A checagem continua disponível para autorizar a operação na hora sem esperar renovar o JWT.
 */
export function institutionLinksRoutes(deps: {
  service: InstitutionLinksService
  internalToken: string | undefined
}) {
  return new Elysia()
    .post(
      '/auth/internal/institution-link-sources/apply',
      async ({ body, headers, set }) => {
        requireInternalToken(headers, deps.internalToken)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.applySource(body)
      },
      { body: t.Unknown() },
    )
    .get(
      '/auth/internal/institution-links/check',
      async ({ query, headers, set }) => {
        requireInternalToken(headers, deps.internalToken)
        set.headers['cache-control'] = 'private, no-store'
        return deps.service.check({
          subjectId: query.subjectId,
          subjectKind: query.subjectKind,
          institutionId: query.institutionId,
          role: query.role,
        })
      },
      { query: CheckInstitutionLinkQuery },
    )
}
