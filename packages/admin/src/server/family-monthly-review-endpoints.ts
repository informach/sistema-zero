import 'server-only'
import {
  FamilyRiderReviewEndRequestSchema,
  FamilyRiderReviewPageRequestSchema,
  FamilyRiderReviewRetryRequestSchema,
  RecurringAmountReviewListQuerySchema,
  RecurringAmountTeamResolutionRequestSchema,
} from '@sistemazero/core/commerce/family-order'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  endFamilyRiderReview,
  getFamilyRiderReviews,
  getRecurringAmountReview,
  getRecurringAmountReviews,
  resolveRecurringAmountReview,
  retryFamilyRiderReview,
} from './family-monthly-reviews'
import { forwardUpstream } from './forward'
import type { GatewayResponse } from './gateway'
import { requireLocalAdminSession } from './local-admin-session'

/**
 * Rotas locais da tela "Mensalidade da família": ler é da equipe (`allowStaff`); fechar,
 * conferir de novo e encerrar são da administração (a borda e os serviços conferem de novo). O
 * corpo é estrito e pequeno; nada passa adiante sem passar pelo contrato do Core.
 */
const NO_STORE = { 'cache-control': 'private, no-store' }

function invalid(status: 400 | 413 = 400) {
  return NextResponse.json(
    { error: { code: 'INVALID_INPUT', message: 'Conferência inválida.' } },
    { status, headers: NO_STORE },
  )
}

function forward(result: GatewayResponse<unknown>) {
  const response = forwardUpstream(result)
  response.headers.set('cache-control', 'private, no-store')
  return response
}

async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T | NextResponse> {
  if (
    request.headers.has('content-encoding') ||
    !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')
  )
    return invalid()
  let body: unknown
  try {
    body = await readJsonBodyWithLimit(request, 2048, request.signal)
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError) return invalid(413)
    if (error instanceof InvalidJsonBodyError) return invalid()
    throw error
  }
  const parsed = schema.safeParse(body)
  return parsed.success ? parsed.data : invalid()
}

async function read(request: Request) {
  return requireLocalAdminSession('Sem permissão para consultar a mensalidade da família.', {
    allowStaff: true,
    signal: request.signal,
  })
}

async function write(request: Request) {
  return requireLocalAdminSession('Sem permissão para mexer na mensalidade da família.', {
    signal: request.signal,
  })
}

export async function listRecurringAmountReviews(request: Request) {
  const session = await read(request)
  if (session instanceof NextResponse) return session
  const query = new URL(request.url).searchParams
  if (
    [...query.keys()].some((key) => key !== 'limit' && key !== 'cursor') ||
    query.getAll('limit').length > 1 ||
    query.getAll('cursor').length > 1
  )
    return invalid()
  const parsed = RecurringAmountReviewListQuerySchema.safeParse(Object.fromEntries(query))
  if (!parsed.success) return invalid()
  return forward(await getRecurringAmountReviews(parsed.data, request.signal))
}

export async function recurringAmountReviewDetail(request: Request, id: string) {
  const session = await read(request)
  if (session instanceof NextResponse) return session
  if (!z.uuid().safeParse(id).success) return invalid()
  return forward(await getRecurringAmountReview(id, request.signal))
}

export async function resolveRecurringAmount(request: Request, id: string) {
  const session = await write(request)
  if (session instanceof NextResponse) return session
  if (!z.uuid().safeParse(id).success) return invalid()
  const body = await readBody(request, RecurringAmountTeamResolutionRequestSchema)
  if (body instanceof NextResponse) return body
  return forward(await resolveRecurringAmountReview(id, body, request.signal))
}

export async function listFamilyRiderReviews(request: Request) {
  const session = await read(request)
  if (session instanceof NextResponse) return session
  const query = new URL(request.url).searchParams
  if (
    [...query.keys()].some((key) => key !== 'limit' && key !== 'after') ||
    query.getAll('limit').length > 1 ||
    query.getAll('after').length > 1 ||
    (query.get('after')?.length ?? 0) > 1024
  )
    return invalid()
  let after: unknown = null
  try {
    if (query.has('after')) after = JSON.parse(query.get('after') ?? '')
  } catch {
    return invalid()
  }
  const parsed = FamilyRiderReviewPageRequestSchema.safeParse({
    ...(query.has('limit') ? { limit: Number(query.get('limit')) } : {}),
    after,
  })
  if (!parsed.success) return invalid()
  return forward(await getFamilyRiderReviews(parsed.data, request.signal))
}

export async function familyRiderReviewAction(request: Request, action: string) {
  if (action !== 'retry' && action !== 'end')
    return NextResponse.json(
      { error: { code: 'NOT_FOUND', message: 'Ação desconhecida.' } },
      { status: 404, headers: NO_STORE },
    )
  const session = await write(request)
  if (session instanceof NextResponse) return session
  if (action === 'retry') {
    const body = await readBody(request, FamilyRiderReviewRetryRequestSchema)
    if (body instanceof NextResponse) return body
    return forward(await retryFamilyRiderReview(body, request.signal))
  }
  const body = await readBody(request, FamilyRiderReviewEndRequestSchema)
  if (body instanceof NextResponse) return body
  return forward(await endFamilyRiderReview(body, request.signal))
}
