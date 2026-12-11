import { createAuthorityWindow } from '@sistemazero/core/contracts'
import {
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonBodyWithLimit,
} from '@sistemazero/core/http'
import { IdentityUuidSchema, SUPERADMIN_ONLY } from '@sistemazero/core/identity'
import {
  ConfirmProfileMergeStaffCaseSchema,
  PrepareProfileMergeStaffCaseSchema,
  type ProfileMergeStaffCaseView,
  ProfileMergeStaffCaseViewSchema,
} from '@sistemazero/core/profile-merge'
import { z } from 'zod'
import type { SessionUser } from '../lib/types'
import { adminDocumentAuthority } from './admin-document-authority'
import type { CallOpts, GatewayResponse } from './gateway'

type Dependencies = {
  session(request: Request): Promise<SessionUser | Response>
  gateway(path: string, options: CallOpts): Promise<GatewayResponse>
}
const PrepareSchema = PrepareProfileMergeStaffCaseSchema.extend({ runId: IdentityUuidSchema })
const ConfirmSchema = ConfirmProfileMergeStaffCaseSchema.extend({ runId: IdentityUuidSchema })
const ReadSchema = z.strictObject({ runId: IdentityUuidSchema, caseId: IdentityUuidSchema })
const ReplySchema = z.strictObject({ case: ProfileMergeStaffCaseViewSchema })
const response = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { 'cache-control': 'private, no-store' },
  })
const fail = (code: string, message: string, status: number) =>
  response({ error: { code, message } }, status)
const unavailable = () =>
  fail(
    'FAMILY_AUTHORITY_UNAVAILABLE',
    'Não foi possível conferir a junção agora. Tente novamente.',
    503,
  )
const failures: Record<string, { status: number; message: string }> = {
  UNAUTHORIZED: { status: 401, message: 'Entre novamente com sua conta da equipe.' },
  FORBIDDEN: {
    status: 403,
    message: 'Sua conta não pode conferir esta reversão. Um vínculo pessoal exige outro operador.',
  },
  PARENT_REAUTH_REQUIRED: { status: 403, message: 'Confirme sua identidade antes de continuar.' },
  SESSION_CHANGED: { status: 409, message: 'A sessão mudou. Reabra esta página.' },
  PROFILE_MERGE_NOT_FOUND: {
    status: 404,
    message: 'Esta junção ou conferência não está disponível.',
  },
  PROFILE_NOT_FOUND: { status: 404, message: 'Um perfil da junção não está disponível.' },
  PROFILE_MERGE_CONSENT_MISMATCH: {
    status: 409,
    message: 'O caso venceu ou os fatos mudaram. Faça uma nova conferência.',
  },
  PROFILE_MERGE_CONFLICT: {
    status: 409,
    message: 'Há outra junção em andamento. Confira o estado atual.',
  },
  TOO_MANY_REQUESTS: { status: 429, message: 'Aguarde um pouco antes de tentar novamente.' },
  RATE_LIMIT_EXCEEDED: { status: 429, message: 'Aguarde um pouco antes de tentar novamente.' },
}
const RefusalSchema = z.object({ error: z.object({ code: z.string() }) })
type Command = {
  runId: string
  path: string
  options: CallOpts
  matches(view: ProfileMergeStaffCaseView): boolean
}

/** A própria sessão apresenta e confirma o mesmo caso; resposta perdida tem consulta explícita. */
export function createProfileMergeRevertHandlers(deps: Dependencies) {
  async function run(request: Request, prepare: (raw: unknown) => Command) {
    try {
      request.signal.throwIfAborted()
      const current = await deps.session(request)
      if (current instanceof Response) {
        current.headers.set('cache-control', 'private, no-store')
        return current
      }
      const authority = adminDocumentAuthority(request, current, SUPERADMIN_ONLY)
      if (!authority.ok) {
        if (authority.reason === 'session_changed')
          return fail('SESSION_CHANGED', 'A sessão mudou. Reabra esta página.', 409)
        if (authority.reason === 'regular_required')
          return fail('UNAUTHORIZED', 'Use sua sessão regular atual.', 401)
        return fail('FORBIDDEN', 'Sem permissão para esta operação.', 403)
      }
      if (
        request.method !== 'POST' ||
        request.headers.has('content-encoding') ||
        !/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')
      )
        return fail('INVALID_INPUT', 'Conferência inválida.', 400)
      const command = prepare(await readJsonBodyWithLimit(request, 12 * 1024, request.signal))
      const window = createAuthorityWindow({
        clock: () => new Date(),
        unavailable: () => new Error('Conferência indisponível.'),
      })
      const result = await deps.gateway(command.path, {
        ...command.options,
        documentSessionId: authority.actor.sessionId,
        signal: request.signal,
        timeoutMs: window.remainingMs(),
      })
      request.signal.throwIfAborted()
      window.current()
      if (result.status !== 200) {
        const refused = RefusalSchema.safeParse(result.body)
        const known = refused.success ? failures[refused.data.error.code] : undefined
        return refused.success && known?.status === result.status
          ? fail(refused.data.error.code, known.message, known.status)
          : unavailable()
      }
      const parsed = ReplySchema.safeParse(result.body)
      if (!parsed.success) return unavailable()
      const view = parsed.data.case
      if (
        view.operator.userId !== authority.actor.userId ||
        view.operator.sessionId !== authority.actor.sessionId ||
        view.current.runId !== command.runId ||
        !command.matches(view)
      )
        return unavailable()
      createAuthorityWindow({
        clock: () => new Date(),
        unavailable: () => new Error('Conferência vencida.'),
        parent: view.window,
      }).current()
      window.current()
      return response(parsed.data)
    } catch (cause) {
      request.signal.throwIfAborted()
      if (cause instanceof RequestBodyTooLargeError)
        return fail('PAYLOAD_TOO_LARGE', 'Pedido grande demais.', 413)
      if (cause instanceof InvalidJsonBodyError || cause instanceof z.ZodError)
        return fail('INVALID_INPUT', 'Conferência inválida.', 400)
      return unavailable()
    }
  }
  return {
    prepare: (request: Request) =>
      run(request, (raw) => {
        const { runId, ...command } = PrepareSchema.parse(raw)
        return {
          runId,
          path: `/auth/admin/profile-merges/${runId}/revert-cases`,
          options: { method: 'POST', body: command },
          matches: (view) =>
            view.requestId === command.requestId &&
            view.reason === command.reason &&
            view.note === command.note,
        }
      }),
    read: (request: Request) =>
      run(request, (raw) => {
        const { runId, caseId } = ReadSchema.parse(raw)
        return {
          runId,
          path: `/auth/admin/profile-merges/${runId}/revert-cases/${caseId}`,
          options: { method: 'GET' },
          matches: (view) => view.caseId === caseId,
        }
      }),
    confirm: (request: Request) =>
      run(request, (raw) => {
        const { runId, ...command } = ConfirmSchema.parse(raw)
        return {
          runId,
          path: `/auth/admin/profile-merges/${runId}/revert`,
          options: { method: 'POST', body: command },
          matches: (view) =>
            view.state === 'confirmed' &&
            view.caseId === command.caseId &&
            view.nonce === command.nonce &&
            view.inspectionHash === command.inspectionHash,
        }
      }),
  }
}
