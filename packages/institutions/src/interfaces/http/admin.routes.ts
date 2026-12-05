import {
  INSTITUTION_CREATABLE_CONTRACT_MODES,
  INSTITUTION_CREATABLE_KINDS,
  INSTITUTION_KINDS,
  INSTITUTION_STATUSES,
  isCreatableInstitutionKind,
} from '@sistemazero/core/institutions'
import { Elysia, t } from 'elysia'
import type { InstitutionAdminService } from '../../application/institution-admin.service'
import type { InstitutionAssignmentService } from '../../application/institution-assignment.service'
import type { InstitutionPeopleService } from '../../application/institution-people.service'
import type { InstitutionSchoolAdminService } from '../../application/institution-school-admin.service'
import { assertInternalCaller, requireTeam, staffActor } from './auth'

/** O filtro da lista lê o histórico inteiro (clínica e parceira antigas aparecem no filtro). */
const listedKind = t.Union(INSTITUTION_KINDS.map((k) => t.Literal(k)))
/** E1: só a escola é criada, só com a grade (a clínica, a parceira e o código saíram). */
const kind = t.Union(INSTITUTION_CREATABLE_KINDS.map((k) => t.Literal(k)))
const status = t.Union(INSTITUTION_STATUSES.map((s) => t.Literal(s)))
const contractModes = t.Array(
  t.Union(INSTITUTION_CREATABLE_CONTRACT_MODES.map((m) => t.Literal(m))),
  { minItems: 1, maxItems: INSTITUTION_CREATABLE_CONTRACT_MODES.length },
)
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
 * E1 (04/12/2026): só escola com a grade é criada ou mudada; o código da instituição saiu.
 */
export function adminRoutes(deps: {
  service: InstitutionAdminService
  people: InstitutionPeopleService
  /**
   * G (revisão): o resumo de cada escola na lista (`school`), calculado de uma vez para a lista
   * inteira. Sem ele (os testes de antes), a lista vem só com o cadastro.
   */
  schoolAdmin?: Pick<InstitutionSchoolAdminService, 'summaries'>
  requireAdminEnabled: boolean
  internalToken?: string
}) {
  return new Elysia({ prefix: '/institutions/admin/institutions' })
    .onTransform(({ headers, request }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      requireTeam(headers, deps.requireAdminEnabled, { admin: needsAdmin(request) })
    })
    .get(
      '',
      async ({ query }) => {
        const items = await deps.service.list({ kind: query.kind })
        if (!deps.schoolAdmin) return { items }
        // A lista do Admin mostra os números de cada escola sem ler o bloco de cada uma (G).
        const summaries = await deps.schoolAdmin.summaries(
          items.filter((item) => isCreatableInstitutionKind(item.kind)).map((item) => item.id),
        )
        return { items: items.map((item) => ({ ...item, school: summaries.get(item.id) ?? null })) }
      },
      { query: t.Object({ kind: t.Optional(listedKind) }) },
    )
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
          // E2: o nome da unidade (a régua é do serviço; `null` ou vazio apaga).
          unitName: t.Optional(t.Nullable(t.String({ maxLength: 200 }))),
        }),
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
 * Lote 18: o bloco "Tarefas" da página da instituição no Admin (`GET /:id/assignments`, leitura da
 * equipe, a mesma defesa das rotas de cima, com `private, no-store`): a contagem por fase e as 50
 * mais novas, sem nomes de crianças e sem fatos (regra adotada 86).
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
