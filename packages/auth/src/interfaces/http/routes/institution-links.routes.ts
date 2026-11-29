import { Elysia } from 'elysia'
import type { InstitutionLinksService } from '../../../application/institution-links/institution-links.service'
import {
  CheckInstitutionLinkQuery,
  InstitutionLinkIdParams,
  SaveInstitutionLinkBody,
} from '../dtos'
import { requireInternalToken } from '../internal-auth'

/**
 * Vínculos com instituições (Famílias e Escolas, lote 10), S2S como as outras
 * `/auth/internal/*`: mesma guarda (`x-internal-token` = `AUTH_INTERNAL_TOKEN`, obrigatório em
 * produção) e resposta `private, no-store`. Na borda desde o lote 11, no módulo opcional das
 * instituições do gateway: HMAC só do consumidor `institutions` (o aceite do convite grava, o
 * retirar da equipe encerra).
 *
 * - `POST /auth/internal/institution-links`: grava (cria ou atualiza o vínculo não encerrado do
 *   mesmo sujeito, instituição e papel). 201 criou, 200 atualizou. Conta ou perfil inexistente
 *   → 404; aluno exige perfil e a equipe exige conta → 400.
 * - `POST /auth/internal/institution-links/:id/end`: encerra (idempotente; id desconhecido → 404).
 * - `GET /auth/internal/institution-links/check?subjectId=&institutionId=[&role=][&subjectKind=]`:
 *   há vínculo ativo e no prazo agora, sem esperar a renovação do token?
 */
export function institutionLinksRoutes(deps: {
  service: InstitutionLinksService
  internalToken: string | undefined
}) {
  return new Elysia()
    .post(
      '/auth/internal/institution-links',
      async ({ body, headers, set }) => {
        requireInternalToken(headers, deps.internalToken)
        set.headers['cache-control'] = 'private, no-store'
        const result = await deps.service.save({
          subjectId: body.subjectId,
          subjectKind: body.subjectKind,
          institutionId: body.institutionId,
          institutionKind: body.institutionKind,
          role: body.role,
          // Ausente = conserva o gravado; `null` apaga (o ano e o fim).
          grade: body.grade,
          status: body.status,
          startsAt: body.startsAt ? new Date(body.startsAt) : undefined,
          endsAt:
            body.endsAt === undefined ? undefined : body.endsAt ? new Date(body.endsAt) : null,
        })
        set.status = result.created ? 201 : 200
        return result
      },
      { body: SaveInstitutionLinkBody },
    )
    .post(
      '/auth/internal/institution-links/:id/end',
      async ({ params, headers, set }) => {
        requireInternalToken(headers, deps.internalToken)
        set.headers['cache-control'] = 'private, no-store'
        return { link: await deps.service.end(params.id) }
      },
      { params: InstitutionLinkIdParams },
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
