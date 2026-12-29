import {
  EditLearnerProfileDetailsCommandSchema,
  LearnerProfileDetailsReceiptSchema,
  LearnerProfileDetailsSchema,
} from '@sistemazero/core/family-identity'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { isSameOriginRequest } from '../lib/csrf'
import type { CallOpts, GatewayModule, GatewayResponse } from '../server/gateway'
import { type SessionModule, SessionUnavailableError } from '../server/session'

type LearnerGateway = (path: string, options: CallOpts) => Promise<GatewayResponse>
const path = '/auth/kids/profile/details'
function response(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
}
function error(code: string, message: string, status: number) {
  return response({ error: { code, message } }, status)
}
function unavailable() {
  return error(
    'SERVICE_UNAVAILABLE',
    'Não foi possível consultar seu perfil agora. Tente de novo.',
    503,
  )
}
function invalid() {
  return error('VALIDATION_ERROR', 'Confira os campos antes de salvar.', 400)
}
function upstreamError(result: GatewayResponse) {
  const code =
    result.body &&
    typeof result.body === 'object' &&
    'error' in result.body &&
    result.body.error &&
    typeof result.body.error === 'object' &&
    'code' in result.body.error
      ? result.body.error.code
      : null
  if (result.status === 401) return error('UNAUTHORIZED', 'Entre novamente para continuar.', 401)
  if (result.status === 403)
    return error(
      'STUDY_ACCESS_REQUIRED',
      'Peça ajuda ao seu responsável para acessar seu perfil.',
      403,
    )
  if (
    result.status === 409 &&
    [
      'PROFILE_DETAILS_VERSION_CONFLICT',
      'GUARDIAN_VERSION_CONFLICT',
      'PROFILE_DETAILS_REQUEST_CONFLICT',
    ].includes(typeof code === 'string' ? code : '')
  )
    return error(
      String(code),
      'Seu perfil ou sua autorização mudou. Carregue os dados atuais para conferir.',
      409,
    )
  if (result.status === 400 && code === 'VALIDATION_ERROR') return invalid()
  if (result.status === 429)
    return error('RATE_LIMITED', 'Aguarde um pouco antes de tentar novamente.', 429)
  return unavailable()
}

/** Sem consulta de propriedade financeira: o Auth revalida a autorização real de estudo. */
export function createLearnerProfileRoutes(
  session: Pick<SessionModule, 'audience' | 'getSession'>,
  gateway: LearnerGateway,
  refresh: Pick<GatewayModule, 'refreshSession'>,
) {
  async function actor(request: Request) {
    if (session.audience !== 'kids') return error('NOT_FOUND', 'Página não encontrada.', 404)
    let user: Awaited<ReturnType<SessionModule['getSession']>>
    try {
      user = await session.getSession()
    } catch (cause) {
      if (cause instanceof SessionUnavailableError) return unavailable()
      throw cause
    }
    if (!user) return error('UNAUTHORIZED', 'Entre novamente para continuar.', 401)
    if (
      user.status !== 'active' ||
      user.kids?.kind !== 'student' ||
      !user.activeProfile ||
      user.act
    )
      return error('STUDENT_SESSION_REQUIRED', 'Use seu próprio acesso de aluno.', 403)
    const id = IdentityUuidSchema.safeParse(user.id),
      sid = IdentityUuidSchema.safeParse(user.kids.sessionId),
      document = IdentityUuidSchema.safeParse(request.headers.get('x-sz-session'))
    if (!id.success || !sid.success)
      return error('UNAUTHORIZED', 'Entre novamente para continuar.', 401)
    if (!document.success || document.data !== sid.data)
      return error('SESSION_CHANGED', 'A sessão mudou. Abra esta página novamente.', 409)
    if (new URL(request.url).search) return invalid()
    return { profileId: id.data }
  }
  return {
    GET: async (request: Request) => {
      const student = await actor(request)
      if (student instanceof Response) return student
      const result = await gateway(path, { signal: request.signal })
      request.signal.throwIfAborted()
      if (result.status !== 200) return upstreamError(result)
      const details = LearnerProfileDetailsSchema.safeParse(result.body)
      if (!details.success || details.data.profileId !== student.profileId) return unavailable()
      return response(details.data)
    },
    PATCH: async (request: Request) => {
      const student = await actor(request)
      if (student instanceof Response) return student
      if (
        !isSameOriginRequest({
          secFetchSite: request.headers.get('sec-fetch-site'),
          origin: request.headers.get('origin'),
          host:
            request.headers.get('x-forwarded-host') ??
            request.headers.get('host') ??
            new URL(request.url).host,
        })
      )
        return error('FORBIDDEN', 'Abra seu perfil no Sistema Zero para continuar.', 403)
      let body: unknown
      try {
        body = await readJsonBodyWithLimit(request, 4096, request.signal)
      } catch (cause) {
        request.signal.throwIfAborted()
        return cause instanceof RequestBodyTooLargeError
          ? error('PAYLOAD_TOO_LARGE', 'O pedido ultrapassa o tamanho permitido.', 413)
          : invalid()
      }
      const command = EditLearnerProfileDetailsCommandSchema.safeParse(body)
      if (!command.success) return invalid()
      const result = await gateway(path, {
        method: 'PATCH',
        body: command.data,
        signal: request.signal,
      })
      request.signal.throwIfAborted()
      if (result.status !== 200) return upstreamError(result)
      const receipt = LearnerProfileDetailsReceiptSchema.safeParse(result.body)
      if (
        !receipt.success ||
        receipt.data.profileId !== student.profileId ||
        receipt.data.requestId !== command.data.requestId ||
        receipt.data.detailsVersion !== command.data.expectedDetailsVersion + 1
      )
        return unavailable()
      if (command.data.changes.publicNickname !== undefined)
        await refresh.refreshSession({ afterMutation: true })
      return response(receipt.data)
    },
  }
}
