import { ParentCourseProgressSchema } from '@sistemazero/core/family-identity/parent-progress'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import type { SessionModule } from '../server/session'
import {
  parentRequestError as error,
  readParentDocumentSession,
  privateParentResponse as response,
} from './parent-document-session'

/** Qualified guardian report, not a lesson content route and never an account-owned fallback. */
export function createParentCourseProgressRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
) {
  const unavailable = () =>
    error('PARENT_PROGRESS_UNAVAILABLE', 'Não conseguimos consultar o progresso agora.', 503)
  return {
    GET: async (
      request: Request,
      context: { params: Promise<{ profileId: string; courseId: string }> },
    ) => {
      const parent = await readParentDocumentSession(session, request)
      if (parent instanceof Response) return parent
      const params = await context.params
      const profile = IdentityUuidSchema.safeParse(params.profileId),
        course = IdentityUuidSchema.safeParse(params.courseId)
      if (!profile.success || !course.success || new URL(request.url).searchParams.size > 0)
        return error('VALIDATION_ERROR', 'A consulta de progresso é inválida.', 400)
      let result: GatewayResponse
      try {
        result = await gateway(
          `/members/parents/children/${profile.data}/courses/${course.data}/progress`,
          { signal: request.signal, timeoutMs: 10_000 },
        )
      } catch {
        request.signal.throwIfAborted()
        return unavailable()
      }
      request.signal.throwIfAborted()
      if (result.status === 200) {
        const parsed = ParentCourseProgressSchema.safeParse(result.body)
        if (
          !parsed.success ||
          parsed.data.profileId !== profile.data ||
          parsed.data.courseId !== course.data
        )
          return unavailable()
        return response(parsed.data)
      }
      if (result.status === 401)
        return error('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
      if (result.status === 403)
        return error('FORBIDDEN', 'Esta consulta não está disponível nesta sessão.', 403)
      const body = result.body
      const code =
        typeof body === 'object' &&
        body !== null &&
        'error' in body &&
        typeof body.error === 'object' &&
        body.error !== null &&
        'code' in body.error
          ? body.error.code
          : null
      if (result.status === 404 && (code === 'CONTENT_NOT_FOUND' || code === 'COURSE_NOT_FOUND'))
        return error('PARENT_PROGRESS_NOT_FOUND', 'Este progresso não está disponível.', 404)
      if (result.status === 409 && code === 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED')
        return error(
          'PARENT_PROGRESS_PENDING',
          'O histórico desta criança ainda está sendo preparado.',
          409,
        )
      return unavailable()
    },
  }
}
