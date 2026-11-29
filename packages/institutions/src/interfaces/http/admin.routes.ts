import {
  INSTITUTION_CONTRACT_MODES,
  INSTITUTION_KINDS,
  INSTITUTION_STATUSES,
} from '@sistemazero/core/institutions'
import { Elysia, t } from 'elysia'
import type { InstitutionAdminService } from '../../application/institution-admin.service'
import type { InstitutionAssignmentService } from '../../application/institution-assignment.service'
import type { InstitutionPeopleService } from '../../application/institution-people.service'
import { assertInternalCaller, requireTeam, staffActor } from './auth'

const kind = t.Union(INSTITUTION_KINDS.map((k) => t.Literal(k)))
const status = t.Union(INSTITUTION_STATUSES.map((s) => t.Literal(s)))
const contractModes = t.Array(t.Union(INSTITUTION_CONTRACT_MODES.map((m) => t.Literal(m))), {
  minItems: 1,
  maxItems: INSTITUTION_CONTRACT_MODES.length,
})
const idParams = t.Object({ id: t.String({ format: 'uuid' }) })
const invitationParams = t.Object({
  id: t.String({ format: 'uuid' }),
  invitationId: t.String({ format: 'uuid' }),
})

/**
 * A entrada no espaço é da equipe inteira; o resto que grava é só de admin (convidar, reenviar,
 * cancelar e retirar pessoas também).
 */
function needsAdmin(request: Request): boolean {
  if (request.method === 'GET' || request.method === 'HEAD') return false
  return !new URL(request.url).pathname.endsWith('/entries')
}

/**
 * Rotas da equipe do Sistema Zero (Admin, grupo Instituições). Chegam pelo gateway: JWT e papéis
 * lá; aqui a prova de origem (`x-internal-token`) e a defesa em profundidade dos cabeçalhos.
 * Pessoas e convites (lote 11): contrato em docs/familias-e-escolas/contratos/lote-11-api.md.
 */
export function adminRoutes(deps: {
  service: InstitutionAdminService
  people: InstitutionPeopleService
  requireAdminEnabled: boolean
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/admin/institutions' })
    .onTransform(({ headers, request }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      requireTeam(headers, deps.requireAdminEnabled, { admin: needsAdmin(request) })
    })
    .get('', async ({ query }) => ({ items: await deps.service.list({ kind: query.kind }) }), {
      query: t.Object({ kind: t.Optional(kind) }),
    })
    .post(
      '',
      async ({ body, headers, set }) => {
        const institution = await deps.service.create(
          body,
          staffActor(headers, deps.requireAdminEnabled),
        )
        set.status = 201
        return { institution }
      },
      {
        body: t.Object({
          kind,
          name: t.String({ minLength: 2, maxLength: 200 }),
          contractModes,
          document: t.Optional(t.Nullable(t.String({ maxLength: 32 }))),
        }),
      },
    )
    .get('/:id', async ({ params }) => ({ institution: await deps.service.get(params.id) }), {
      params: idParams,
    })
    .patch(
      '/:id',
      async ({ params, body }) => ({ institution: await deps.service.update(params.id, body) }),
      {
        params: idParams,
        body: t.Object({
          name: t.Optional(t.String({ minLength: 2, maxLength: 200 })),
          status: t.Optional(status),
          contractModes: t.Optional(contractModes),
        }),
      },
    )
    .post(
      '/:id/codes',
      async ({ params, body, headers, set }) => {
        const code = await deps.service.createCode(
          params.id,
          body.code ?? undefined,
          staffActor(headers, deps.requireAdminEnabled),
        )
        set.status = 201
        return { code }
      },
      {
        params: idParams,
        body: t.Object({ code: t.Optional(t.Nullable(t.String({ maxLength: 64 }))) }),
      },
    )
    .post(
      '/:id/entries',
      async ({ params, body, headers, set }) => {
        const entry = await deps.service.recordEntry(
          params.id,
          body.reason,
          staffActor(headers, deps.requireAdminEnabled),
        )
        set.status = 201
        return { entry }
      },
      { params: idParams, body: t.Object({ reason: t.String({ maxLength: 1000 }) }) },
    )
    .get('/:id/people', async ({ params }) => ({ people: await deps.people.people(params.id) }), {
      params: idParams,
    })
    .post(
      '/:id/invitations',
      async ({ params, body, headers, set }) => {
        const result = await deps.people.invite(
          params.id,
          body,
          staffActor(headers, deps.requireAdminEnabled),
        )
        set.status = 201
        return result
      },
      {
        params: idParams,
        body: t.Object({
          email: t.String({ minLength: 3, maxLength: 320 }),
          // Papel conferido no serviço contra o tipo da instituição (frase da regra no 400).
          role: t.String({ minLength: 1, maxLength: 32 }),
        }),
      },
    )
    .post(
      '/:id/invitations/:invitationId/resend',
      async ({ params, headers }) =>
        deps.people.resend(
          params.id,
          params.invitationId,
          staffActor(headers, deps.requireAdminEnabled),
        ),
      { params: invitationParams },
    )
    .post(
      '/:id/invitations/:invitationId/revoke',
      async ({ params, headers }) =>
        deps.people.revoke(
          params.id,
          params.invitationId,
          staffActor(headers, deps.requireAdminEnabled),
        ),
      { params: invitationParams },
    )
}

/**
 * Lote 18: o bloco "Tarefas e planos" da página da instituição no Admin (`GET /:id/assignments`,
 * leitura da equipe, a mesma defesa das rotas de cima, com `private, no-store`): a contagem por fase
 * e as 50 mais novas, sem nomes de crianças, sem o objetivo do plano e sem fatos (regra adotada 86).
 * Montada só com o serviço da tarefa (os testes de antes não a têm).
 */
export function adminAssignmentRoutes(deps: {
  assignments: InstitutionAssignmentService
  requireAdminEnabled: boolean
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/admin/institutions' })
    .onTransform(({ headers, request, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      requireTeam(headers, deps.requireAdminEnabled, { admin: needsAdmin(request) })
    })
    .get('/:id/assignments', ({ params }) => deps.assignments.adminView(params.id.toLowerCase()), {
      params: idParams,
    })
}
