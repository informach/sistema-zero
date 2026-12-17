import 'server-only'
import {
  ActivityAssessmentCandidatesQuerySchema,
  ActivityAssessmentCandidatesSchema,
  ActivityGuardianLearningReportSchema,
  ActivityLearningQuerySchema,
  ActivityLearningReportSchema,
} from '@sistemazero/core/activity-learning'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import type { z } from 'zod'
import { documentMatchesParentSession, readParentSession } from '../lib/parent-session'
import type { ActivityGateway, ActivitySession } from './activity-player'

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
const failure = (status: number, message: string) =>
  reply({ error: { code: 'ACTIVITY_LEARNING_UNAVAILABLE', message } }, status)

export function createActivityLearningRoutes(deps: {
  session: ActivitySession
  gateway: ActivityGateway
}) {
  async function read<T>(
    request: Request,
    path: string,
    schema: z.ZodType<T>,
    querySchema: z.ZodType<unknown>,
    guardian = false,
    accepts?: (value: T, query: Record<string, string>) => boolean,
  ) {
    try {
      const user = await deps.session.getSession()
      if (!user) return failure(401, 'Entre novamente para consultar as atividades.')
      if (guardian) {
        const verdict = readParentSession(user, { allowSupport: true })
        if (!verdict.ok || request.headers.get('x-sz-viewer') !== user.id)
          return failure(403, 'Use a própria sessão do responsável.')
        if (!documentMatchesParentSession(request, verdict.parent))
          return failure(409, 'A sessão mudou. Abra a página novamente.')
      } else if (user.status !== 'active' || user.kids?.kind !== 'student' || !user.activeProfile)
        return failure(403, 'Use a sessão da criança para consultar suas atividades.')
      if (!guardian && request.headers.get('x-sz-session') !== user.kids?.sessionId)
        return failure(409, 'A sessão mudou. Abra a página novamente.')
      const params = new URL(request.url).searchParams
      for (const key of params.keys())
        if (params.getAll(key).length !== 1) return failure(400, 'Página inválida.')
      const query = Object.fromEntries(params)
      if (!querySchema.safeParse(query).success) return failure(400, 'Página inválida.')
      const result = await deps.gateway(path, {
        method: 'GET',
        signal: request.signal,
        timeoutMs: 8_000,
        query,
      })
      if (result.status >= 400)
        return failure(
          [400, 401, 403, 404, 409, 429].includes(result.status) ? result.status : 503,
          result.status === 403
            ? 'Este acompanhamento não está disponível nesta sessão.'
            : 'Não deu para consultar as atividades agora. Tente novamente.',
        )
      const parsed = schema.safeParse(result.body)
      return parsed.success && (!accepts || accepts(parsed.data, query))
        ? reply(parsed.data)
        : failure(503, 'Não foi possível confirmar o acompanhamento.')
    } catch {
      request.signal.throwIfAborted()
      return failure(503, 'Não deu para consultar as atividades agora. Tente novamente.')
    }
  }
  return {
    mine: {
      GET: (request: Request) =>
        read(
          request,
          '/members/activity-learning',
          ActivityLearningReportSchema,
          ActivityLearningQuerySchema,
        ),
    },
    candidates: {
      GET: (request: Request) =>
        read(
          request,
          '/members/activity-assessments',
          ActivityAssessmentCandidatesSchema,
          ActivityAssessmentCandidatesQuerySchema,
          false,
          (page, query) => page.items.every((item) => item.libraryId === query.libraryId),
        ),
    },
    guardian: {
      async GET(request: Request, { params }: { params: Promise<{ profileId: string }> }) {
        const { profileId } = await params
        if (!IdentityUuidSchema.safeParse(profileId).success)
          return failure(404, 'Não encontramos esta criança.')
        return read(
          request,
          `/members/parents/children/${profileId}/activity-learning`,
          // Só o responsável lê o relatório por questão; a rota da criança segue estrita.
          ActivityGuardianLearningReportSchema,
          ActivityLearningQuerySchema,
          true,
        )
      },
    },
  }
}
