import 'server-only'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import {
  SCHOLARSHIP_AWARD_FILTERS,
  ScholarshipAwardAdminViewSchema,
  ScholarshipAwardRestrictedViewSchema,
  ScholarshipFinanceSummarySchema,
  ScholarshipHistoryEntrySchema,
  ScholarshipLibraryPageSchema,
  ScholarshipLibraryQuerySchema,
  ScholarshipProgramViewSchema,
} from '@sistemazero/core/scholarships'
import { z } from 'zod'
import { type GatewayResponse, gatewayFetch } from './gateway'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)
const NOT_FOUND = {
  status: 404,
  body: { error: { code: 'NOT_FOUND', message: 'Bolsa ou programa não encontrado.' } },
} as const
const OFF_CONTRACT = {
  status: 502,
  body: {
    error: { code: 'UPSTREAM_CONTRACT', message: 'A resposta das bolsas veio fora do contrato.' },
  },
} as const

export const SCHOLARSHIP_AWARD_ACTIONS = ['approve', 'reject', 'cancel', 'revoke', 'renew'] as const
export type ScholarshipAwardAction = (typeof SCHOLARSHIP_AWARD_ACTIONS)[number]

const ProgramList = z.array(ScholarshipProgramViewSchema)
const AwardPage = z.strictObject({
  items: z.array(ScholarshipAwardAdminViewSchema),
  nextCursor: z.string().nullable(),
})
const History = z.array(ScholarshipHistoryEntrySchema)

/**
 * O BFF remonta cada resposta pelo contrato do Core (objetos estritos): um campo a mais, como a
 * justificativa numa lista ou no resumo financeiro, vira erro em vez de chegar à tela.
 */
async function project(
  response: Promise<GatewayResponse<unknown>>,
  schema: z.ZodType,
): Promise<GatewayResponse<unknown>> {
  const result = await response
  if (result.status >= 400) return result
  const parsed = schema.safeParse(result.body)
  return parsed.success ? { status: result.status, body: parsed.data } : OFF_CONTRACT
}

function byId(id: string, work: () => Promise<GatewayResponse<unknown>>) {
  return UUID.test(id) ? work() : Promise.resolve(NOT_FOUND)
}

export function listScholarshipPrograms() {
  return project(gatewayFetch('/members/admin/scholarship-programs'), ProgramList)
}
export function listScholarshipLibraries(search: URLSearchParams) {
  const afterId = search.get('afterId')
  const query = ScholarshipLibraryQuerySchema.safeParse({
    ...(afterId === null ? {} : { afterId }),
    limit: search.get('limit') ?? 100,
  })
  if (!query.success)
    return Promise.resolve({
      status: 400,
      body: { error: { code: 'VALIDATION_ERROR', message: 'Página de bibliotecas inválida.' } },
    })
  return project(
    gatewayFetch('/members/admin/scholarship-libraries', { query: query.data }),
    ScholarshipLibraryPageSchema,
  )
}
export function createScholarshipProgram(body: unknown) {
  return project(
    gatewayFetch('/members/admin/scholarship-programs', { method: 'POST', body }),
    ScholarshipProgramViewSchema,
  )
}
export function updateScholarshipProgram(programId: string, body: unknown) {
  return byId(programId, () =>
    project(
      gatewayFetch(`/members/admin/scholarship-programs/${programId}`, { method: 'PATCH', body }),
      ScholarshipProgramViewSchema,
    ),
  )
}
export function transitionScholarshipProgram(programId: string, body: unknown) {
  return byId(programId, () =>
    project(
      gatewayFetch(`/members/admin/scholarship-programs/${programId}/state`, {
        method: 'POST',
        body,
      }),
      ScholarshipProgramViewSchema,
    ),
  )
}
export function addScholarshipBudget(programId: string, body: unknown) {
  return byId(programId, () =>
    project(
      gatewayFetch(`/members/admin/scholarship-programs/${programId}/budgets`, {
        method: 'POST',
        body,
      }),
      ScholarshipProgramViewSchema,
    ),
  )
}
export function adjustScholarshipBudget(budgetId: string, body: unknown) {
  return byId(budgetId, () =>
    project(
      gatewayFetch(`/members/admin/scholarship-budgets/${budgetId}`, { method: 'PATCH', body }),
      ScholarshipProgramViewSchema,
    ),
  )
}

/** Só os filtros conhecidos seguem ao Gateway; o resto da URL do navegador é ignorado. */
export function listScholarshipAwards(search: URLSearchParams) {
  const filter = search.get('filter') ?? 'pending'
  const programId = search.get('programId')
  const cursor = search.get('cursor')
  const limit = Number(search.get('limit') ?? 50)
  if (
    !(SCHOLARSHIP_AWARD_FILTERS as readonly string[]).includes(filter) ||
    (programId !== null && !UUID.test(programId)) ||
    (cursor !== null && !/^[A-Za-z0-9_-]{1,200}$/.test(cursor)) ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  )
    return Promise.resolve({
      status: 400,
      body: { error: { code: 'VALIDATION_ERROR', message: 'Filtro de bolsas inválido.' } },
    })
  return project(
    gatewayFetch('/members/admin/scholarship-awards', {
      query: { filter, programId, cursor, limit },
    }),
    AwardPage,
  )
}
export function nominateScholarship(body: unknown) {
  return project(
    gatewayFetch('/members/admin/scholarship-awards', { method: 'POST', body }),
    ScholarshipAwardAdminViewSchema,
  )
}
export function decideScholarship(awardId: string, action: string, body: unknown) {
  if (!(SCHOLARSHIP_AWARD_ACTIONS as readonly string[]).includes(action))
    return Promise.resolve(NOT_FOUND)
  return byId(awardId, () =>
    project(
      gatewayFetch(`/members/admin/scholarship-awards/${awardId}/${action}`, {
        method: 'POST',
        body,
      }),
      ScholarshipAwardAdminViewSchema,
    ),
  )
}
export function readScholarshipRestricted(awardId: string) {
  return byId(awardId, () =>
    project(
      gatewayFetch(`/members/admin/scholarship-awards/${awardId}/restricted`),
      ScholarshipAwardRestrictedViewSchema,
    ),
  )
}
export function readScholarshipHistory(awardId: string) {
  return byId(awardId, () =>
    project(gatewayFetch(`/members/admin/scholarship-awards/${awardId}/history`), History),
  )
}
export function readScholarshipFinance() {
  return project(
    gatewayFetch('/members/admin/scholarship-finance'),
    ScholarshipFinanceSummarySchema,
  )
}
