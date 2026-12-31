import 'server-only'
import { adminIdeaSchema, saveCreationIdeaSchema } from '@sistemazero/core/creation-ideas'
import {
  contentRolesViewSchema,
  editorialItemListSchema,
  editorialItemViewSchema,
  teachingCoursesSchema,
  teachingPeopleSchema,
} from '@sistemazero/core/editorial'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import type { z } from 'zod'
import { type GatewayResponse, gatewayFetch } from './gateway'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)
const CHECK_KEY = /^[a-z_]{1,40}$/
const NOT_FOUND = {
  status: 404,
  body: { error: { code: 'NOT_FOUND', message: 'Não encontrado.' } },
} as const
const OFF_CONTRACT = {
  status: 502,
  body: {
    error: {
      code: 'UPSTREAM_CONTRACT',
      message: 'A resposta da Publicação veio fora do contrato.',
    },
  },
} as const

/** Cada resposta passa pelo contrato estrito do core antes de chegar à tela. */
async function project(
  response: Promise<GatewayResponse<unknown>>,
  schema: z.ZodType,
): Promise<GatewayResponse<unknown>> {
  const result = await response
  if (result.status >= 400) return result
  const parsed = schema.safeParse(result.body)
  return parsed.success ? { status: result.status, body: parsed.data } : OFF_CONTRACT
}

/** Os nomes de quem trabalha no conteúdo, para escolher autor e revisor (Lote 16). */
export function listTeachingPeople() {
  return project(gatewayFetch('/auth/admin/teaching-people'), teachingPeopleSchema)
}

/** "Meus cursos": os cursos em que a pessoa da sessão é autora ou revisora (Lote 16). */
export function listMyTeachingCourses() {
  return project(gatewayFetch('/members/admin/teaching/courses'), teachingCoursesSchema)
}

export function listEditorialItems() {
  return project(gatewayFetch('/members/admin/editorial/items'), editorialItemListSchema)
}

export function createEditorialItem(body: unknown) {
  return project(
    gatewayFetch('/members/admin/editorial/items', { method: 'POST', body }),
    editorialItemViewSchema,
  )
}

export function getEditorialItem(id: string) {
  if (!UUID.test(id)) return Promise.resolve(NOT_FOUND)
  return project(gatewayFetch(`/members/admin/editorial/items/${id}`), editorialItemViewSchema)
}

export function updateEditorialItem(id: string, body: unknown) {
  if (!UUID.test(id)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/members/admin/editorial/items/${id}`, { method: 'PATCH', body }),
    editorialItemViewSchema,
  )
}

export function setEditorialCheck(id: string, key: string, body: unknown) {
  if (!UUID.test(id) || !CHECK_KEY.test(key)) return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch(`/members/admin/editorial/items/${id}/checks/${key}`, { method: 'PUT', body }),
    editorialItemViewSchema,
  )
}

export function getContentRoles(targetKind: string, targetId: string) {
  if (!['course', 'track', 'library'].includes(targetKind) || !UUID.test(targetId))
    return Promise.resolve(NOT_FOUND)
  return project(
    gatewayFetch('/members/admin/content-roles', { query: { targetKind, targetId } }),
    contentRolesViewSchema,
  )
}

export function saveContentRoles(body: unknown) {
  return project(
    gatewayFetch('/members/admin/content-roles', { method: 'PUT', body }),
    contentRolesViewSchema,
  )
}

const ideasPath = '/members/admin/creation-ideas'
export function readIdeas() {
  return project(gatewayFetch(ideasPath), adminIdeaSchema.array())
}
export async function writeIdea(body: unknown) {
  const parsed = saveCreationIdeaSchema.safeParse(body)
  if (!parsed.success)
    return {
      status: 400,
      body: { error: { code: 'INVALID_IDEA', message: 'Confira o texto e o período da ideia.' } },
    }
  return project(gatewayFetch(ideasPath, { method: 'POST', body: parsed.data }), adminIdeaSchema)
}
