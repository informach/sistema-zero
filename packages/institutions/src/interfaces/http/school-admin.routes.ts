import { Elysia, t } from 'elysia'
import type { InstitutionSchoolAdminService } from '../../application/institution-school-admin.service'
import { assertInternalCaller, requireTeam, staffActor } from './auth'

const uuid = t.String({ format: 'uuid' })
const idParams = t.Object({ id: uuid })
const contractParams = t.Object({ id: uuid, contractId: uuid })
const chargeParams = t.Object({ id: uuid, chargeId: uuid })
const stepParams = t.Object({ id: uuid, stepId: uuid })
const day = t.String({ maxLength: 20 })
// A régua de cada campo é a do serviço (a frase vai no 400 `SCHOOL_INVALID`): aqui só a forma e um
// teto contra corpo enorme.
const band = t.Object({ from: t.Number(), to: t.Nullable(t.Number()), unitCents: t.Number() })
const contractFields = {
  seats: t.Number(),
  maxTeachers: t.Number(),
  implantationCents: t.Number(),
  startsOn: day,
  endsOn: t.Nullable(day),
  priceBands: t.Array(band, { maxItems: 40 }),
}
const createContractBody = t.Object({
  seats: contractFields.seats,
  maxTeachers: t.Optional(contractFields.maxTeachers),
  implantationCents: t.Optional(contractFields.implantationCents),
  startsOn: contractFields.startsOn,
  endsOn: t.Optional(contractFields.endsOn),
  priceBands: t.Optional(contractFields.priceBands),
})
const patchContractBody = t.Object({
  seats: t.Optional(contractFields.seats),
  maxTeachers: t.Optional(contractFields.maxTeachers),
  implantationCents: t.Optional(contractFields.implantationCents),
  startsOn: t.Optional(contractFields.startsOn),
  endsOn: t.Optional(contractFields.endsOn),
  priceBands: t.Optional(contractFields.priceBands),
})
const modulesBody = t.Object({
  modules: t.Array(
    t.Object({
      module: t.String({ maxLength: 40 }),
      allClasses: t.Boolean(),
      classIds: t.Optional(t.Array(t.String({ maxLength: 64 }), { maxItems: 300 })),
      // Só no módulo Oficinas: os limites (a régua é do Core, no serviço).
      workshopLimits: t.Optional(t.Nullable(t.Unknown())),
    }),
    { maxItems: 5 },
  ),
})
const chargeBody = t.Object({
  kind: t.String({ maxLength: 20 }),
  month: t.Optional(t.String({ maxLength: 10 })),
  dueOn: t.Optional(day),
  pixText: t.Optional(t.Nullable(t.String({ maxLength: 2000 }))),
})
const chargePatchBody = t.Object({
  pixText: t.Optional(t.Nullable(t.String({ maxLength: 2000 }))),
  invoiceStorageKey: t.Optional(t.Nullable(t.String({ maxLength: 600 }))),
  dueOn: t.Optional(day),
})
const stepFields = {
  kind: t.String({ maxLength: 20 }),
  title: t.String({ maxLength: 400 }),
  detail: t.Nullable(t.String({ maxLength: 1000 })),
  scheduledAt: t.Nullable(t.String({ maxLength: 40 })),
  sort: t.Number(),
}
const stepBody = t.Object({
  kind: stepFields.kind,
  title: stepFields.title,
  detail: t.Optional(stepFields.detail),
  scheduledAt: t.Optional(stepFields.scheduledAt),
  sort: t.Optional(stepFields.sort),
})
const stepPatchBody = t.Object({
  kind: t.Optional(stepFields.kind),
  title: t.Optional(stepFields.title),
  detail: t.Optional(stepFields.detail),
  scheduledAt: t.Optional(stepFields.scheduledAt),
  sort: t.Optional(stepFields.sort),
  done: t.Optional(t.Boolean()),
})
const emptyBody = t.Optional(t.Object({}))

/**
 * E2 (Sistema Zero Escola): o que a equipe do Sistema Zero faz na escola pelo Admin. Prefixo
 * `/institutions/admin/institutions`, a mesma defesa do `admin.routes.ts` (o token interno e os
 * `X-Auth-User-*`; leitura da equipe, escrita só admin), com `private, no-store`.
 *
 * - `GET /:id/school`: o bloco da escola (o nome da unidade, os contratos com o preço do mês, as
 *   cobranças, a implantação, as vagas usadas e os professores).
 * - O contrato: `POST /:id/contracts` (o rascunho, 201), `PATCH /:id/contracts/:contractId`,
 *   `DELETE /:id/contracts/:contractId` (descarta o rascunho; o que já entrou em vigor se encerra),
 *   `POST …/activate`, `POST …/notice` `{noticeOn?}`, `POST …/end` (só em vigor ou em aviso) e
 *   `PUT …/modules` `{modules: [{module, allClasses, classIds?, workshopLimits?}]}` (as Oficinas
 *   trazem `workshopLimits`).
 * - As cobranças: `POST /:id/contracts/:contractId/charges` `{kind, month?, dueOn?, pixText?}`
 *   (201), `PATCH /:id/charges/:chargeId` `{pixText?, invoiceStorageKey?, dueOn?}`,
 *   `POST …/paid` `{paidAt?}` e `POST …/cancel`.
 * - A implantação: `POST /:id/contracts/:contractId/steps` (201), `PATCH /:id/steps/:stepId` e
 *   `DELETE /:id/steps/:stepId`.
 *
 * O nome da unidade muda pelo `PATCH /:id` de sempre (`unitName`).
 */
export function schoolAdminRoutes(deps: {
  schoolAdmin: InstitutionSchoolAdminService
  requireAdminEnabled: boolean
  internalToken?: string
}) {
  const actor = (headers: Record<string, string | undefined>) =>
    staffActor(headers, deps.requireAdminEnabled)
  return new Elysia({ prefix: '/institutions/admin/institutions' })
    .onTransform(({ headers, request, set }) => {
      assertInternalCaller(headers['x-internal-token'], deps.internalToken)
      set.headers['cache-control'] = 'private, no-store'
      requireTeam(headers, deps.requireAdminEnabled, {
        admin: request.method !== 'GET' && request.method !== 'HEAD',
      })
    })
    .get(
      '/:id/school',
      async ({ params }) => ({ school: await deps.schoolAdmin.view(params.id.toLowerCase()) }),
      { params: idParams },
    )
    .post(
      '/:id/contracts',
      async ({ params, body, headers, set }) => {
        const contract = await deps.schoolAdmin.createContract(
          params.id.toLowerCase(),
          body,
          actor(headers),
        )
        set.status = 201
        return { contract }
      },
      { params: idParams, body: createContractBody },
    )
    .patch(
      '/:id/contracts/:contractId',
      async ({ params, body, headers }) => ({
        contract: await deps.schoolAdmin.updateContract(
          params.id.toLowerCase(),
          params.contractId.toLowerCase(),
          body,
          actor(headers),
        ),
      }),
      { params: contractParams, body: patchContractBody },
    )
    .delete(
      '/:id/contracts/:contractId',
      async ({ params, headers }) => {
        await deps.schoolAdmin.discard(
          params.id.toLowerCase(),
          params.contractId.toLowerCase(),
          actor(headers),
        )
        return { deleted: true }
      },
      { params: contractParams },
    )
    .post(
      '/:id/contracts/:contractId/activate',
      async ({ params, headers }) => ({
        contract: await deps.schoolAdmin.activate(
          params.id.toLowerCase(),
          params.contractId.toLowerCase(),
          actor(headers),
        ),
      }),
      { params: contractParams, body: emptyBody },
    )
    .post(
      '/:id/contracts/:contractId/notice',
      async ({ params, body, headers }) => ({
        contract: await deps.schoolAdmin.notice(
          params.id.toLowerCase(),
          params.contractId.toLowerCase(),
          { noticeOn: body?.noticeOn },
          actor(headers),
        ),
      }),
      {
        params: contractParams,
        body: t.Optional(t.Object({ noticeOn: t.Optional(day) })),
      },
    )
    .post(
      '/:id/contracts/:contractId/end',
      async ({ params, headers }) => ({
        contract: await deps.schoolAdmin.end(
          params.id.toLowerCase(),
          params.contractId.toLowerCase(),
          actor(headers),
        ),
      }),
      { params: contractParams, body: emptyBody },
    )
    .put(
      '/:id/contracts/:contractId/modules',
      async ({ params, body, headers }) =>
        deps.schoolAdmin.setModules(
          params.id.toLowerCase(),
          params.contractId.toLowerCase(),
          body,
          actor(headers),
        ),
      { params: contractParams, body: modulesBody },
    )
    .post(
      '/:id/contracts/:contractId/charges',
      async ({ params, body, headers, set }) => {
        const charge = await deps.schoolAdmin.createCharge(
          params.id.toLowerCase(),
          params.contractId.toLowerCase(),
          body,
          actor(headers),
        )
        set.status = 201
        return { charge }
      },
      { params: contractParams, body: chargeBody },
    )
    .patch(
      '/:id/charges/:chargeId',
      async ({ params, body, headers }) => ({
        charge: await deps.schoolAdmin.updateCharge(
          params.id.toLowerCase(),
          params.chargeId.toLowerCase(),
          body,
          actor(headers),
        ),
      }),
      { params: chargeParams, body: chargePatchBody },
    )
    .post(
      '/:id/charges/:chargeId/paid',
      async ({ params, body, headers }) => ({
        charge: await deps.schoolAdmin.markPaid(
          params.id.toLowerCase(),
          params.chargeId.toLowerCase(),
          { paidAt: body?.paidAt },
          actor(headers),
        ),
      }),
      {
        params: chargeParams,
        body: t.Optional(t.Object({ paidAt: t.Optional(t.String({ maxLength: 40 })) })),
      },
    )
    .post(
      '/:id/charges/:chargeId/cancel',
      async ({ params, headers }) => ({
        charge: await deps.schoolAdmin.cancelCharge(
          params.id.toLowerCase(),
          params.chargeId.toLowerCase(),
          actor(headers),
        ),
      }),
      { params: chargeParams, body: emptyBody },
    )
    .post(
      '/:id/contracts/:contractId/steps',
      async ({ params, body, headers, set }) => {
        const step = await deps.schoolAdmin.createStep(
          params.id.toLowerCase(),
          params.contractId.toLowerCase(),
          body,
          actor(headers),
        )
        set.status = 201
        return { step }
      },
      { params: contractParams, body: stepBody },
    )
    .patch(
      '/:id/steps/:stepId',
      async ({ params, body, headers }) => ({
        step: await deps.schoolAdmin.updateStep(
          params.id.toLowerCase(),
          params.stepId.toLowerCase(),
          body,
          actor(headers),
        ),
      }),
      { params: stepParams, body: stepPatchBody },
    )
    .delete(
      '/:id/steps/:stepId',
      async ({ params, headers }) => {
        await deps.schoolAdmin.deleteStep(
          params.id.toLowerCase(),
          params.stepId.toLowerCase(),
          actor(headers),
        )
        return { deleted: true }
      },
      { params: stepParams },
    )
}
