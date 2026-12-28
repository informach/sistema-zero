import 'server-only'
import {
  EXAM_VOICE_CONTENT_TYPES,
  examVoiceFormatOf,
} from '@sistemazero/core/activity-interactions'
import {
  ActivityAssessmentCandidatesQuerySchema,
  ActivityAssessmentCandidatesSchema,
  type ActivityAssessmentExplained,
  type ActivityAssessmentExplainedStored,
  ActivityAssessmentGradeInputSchema,
  ActivityAssessmentGradeSchema,
  ActivityGuardianLearningReportSchema,
  ActivityGuardianLearningReportStoredSchema,
  type ActivityGuardianLearningStoredReport,
  ActivityLearningQuerySchema,
  ActivityLearningReportSchema,
} from '@sistemazero/core/activity-learning'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import type { z } from 'zod'
import { documentMatchesParentSession, readParentSession } from '../lib/parent-session'
import { r2PresignGetUgc } from '../server/r2'
import { readMap } from './activity-map-read'
import type { ActivityGateway, ActivitySession } from './activity-player'

/** Os links curtos do desenho e da fala do item c (o navegador nunca vê a chave). */
export interface ExplainedAnswerLinks {
  link(key: string, contentType: string): Promise<string>
}
/** O link vale 10 minutos: o adulto abre o relatório e vê o desenho ou ouve a fala logo depois. */
const LINK_SECONDS = 600
export const privateExplainedAnswerLinks: ExplainedAnswerLinks = {
  link: (key, contentType) =>
    r2PresignGetUgc(key, {
      expiresInSeconds: LINK_SECONDS,
      responseContentType: contentType,
      responseCacheControl: 'private, no-store',
    }),
}

/** Troca a chave do desenho e da fala por um link curto; se o link falhar, o campo fica nulo. */
async function explainedView(
  links: ExplainedAnswerLinks,
  explained: ActivityAssessmentExplainedStored,
): Promise<ActivityAssessmentExplained> {
  const { drawing, voice, ...rest } = explained
  const linkOf = async (key: string, contentType: string) => {
    try {
      return await links.link(key, contentType)
    } catch {
      return null
    }
  }
  const voiceFormat = voice ? examVoiceFormatOf(voice.key) : null
  const [drawingUrl, voiceUrl] = await Promise.all([
    drawing ? linkOf(drawing.key, 'image/png') : null,
    voice && voiceFormat ? linkOf(voice.key, EXAM_VOICE_CONTENT_TYPES[voiceFormat]) : null,
  ])
  return {
    ...rest,
    drawing:
      drawing && drawingUrl
        ? { url: drawingUrl, width: drawing.width, height: drawing.height }
        : null,
    voice: voice && voiceUrl ? { url: voiceUrl, seconds: voice.seconds } : null,
  }
}

async function guardianView(
  links: ExplainedAnswerLinks,
  stored: ActivityGuardianLearningStoredReport,
) {
  const items = await Promise.all(
    stored.assessments.items.map(async (item) => {
      if (!item.report) return item
      const questions = await Promise.all(
        item.report.questions.map(async (question) => ({
          ...question,
          explained: question.explained ? await explainedView(links, question.explained) : null,
        })),
      )
      return { ...item, report: { ...item.report, questions } }
    }),
  )
  return ActivityGuardianLearningReportSchema.parse({
    ...stored,
    assessments: { ...stored.assessments, items },
  })
}

const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
const failure = (status: number, message: string) =>
  reply({ error: { code: 'ACTIVITY_LEARNING_UNAVAILABLE', message } }, status)

const assessmentList = '/members/activity-assessments'

export function createActivityLearningRoutes(deps: {
  session: ActivitySession
  gateway: ActivityGateway
  /** Os links do desenho e da fala do item c no relatório do responsável. */
  links?: ExplainedAnswerLinks
}) {
  const links = deps.links ?? privateExplainedAnswerLinks
  async function read<T>(
    request: Request,
    path: string,
    schema: z.ZodType<T>,
    querySchema: z.ZodType<unknown>,
    guardian = false,
    accepts?: (value: T, query: Record<string, string>) => boolean,
    present: (value: T) => Promise<unknown> = async (value) => value,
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
      // Só a lista de simulados alimenta o atalho do mapa. Relatórios e notas
      // preservam a leitura ou gravação única.
      const result =
        path === assessmentList
          ? await readMap(deps.gateway, request.signal, path, query)
          : await deps.gateway(path, {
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
        ? reply(await present(parsed.data))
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
          assessmentList,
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
          // Só o responsável lê o relatório por questão; a rota da criança segue estrita. O Members
          // manda a chave do desenho e da fala do item c; daqui sai só o link curto.
          ActivityGuardianLearningReportStoredSchema,
          ActivityLearningQuerySchema,
          true,
          undefined,
          (stored) => guardianView(links, stored),
        )
      },
    },
    /**
     * A nota do responsável no item c da 2ª fase da OBMEP (10, 6, 2 ou 0). A sessão própria do
     * responsável, do mesmo documento; a sessão de suporte só lê. A guarda e as conferências da
     * tentativa, do passo e da resposta ficam no Members.
     */
    grade: {
      async PUT(
        request: Request,
        { params }: { params: Promise<{ profileId: string; attemptId: string; stepId: string }> },
      ) {
        try {
          const user = await deps.session.getSession()
          if (!user) return failure(401, 'Entre novamente para dar a nota.')
          const verdict = readParentSession(user, { allowSupport: true })
          if (!verdict.ok || request.headers.get('x-sz-viewer') !== user.id)
            return failure(403, 'Use a própria sessão do responsável.')
          if (!documentMatchesParentSession(request, verdict.parent))
            return failure(409, 'A sessão mudou. Abra a página novamente.')
          if (user.act) return failure(403, 'Esta sessão de suporte só consulta.')
          const ids = await params
          const profile = IdentityUuidSchema.safeParse(ids.profileId)
          const attempt = IdentityUuidSchema.safeParse(ids.attemptId)
          const step = IdentityUuidSchema.safeParse(ids.stepId)
          if (!profile.success || !attempt.success || !step.success)
            return failure(404, 'Não encontramos esta resposta.')
          if (new URL(request.url).searchParams.size > 0) return failure(400, 'Pedido inválido.')
          const body = ActivityAssessmentGradeInputSchema.safeParse(
            await request.json().catch(() => null),
          )
          if (!body.success) return failure(400, 'A nota precisa ser 10, 6, 2 ou 0.')
          const result = await deps.gateway(
            `/members/parents/children/${profile.data}/activity-assessments/${attempt.data}/grades/${step.data}`,
            { method: 'PUT', signal: request.signal, timeoutMs: 15_000, body: body.data },
          )
          if (result.status >= 400)
            return failure(
              [400, 401, 403, 404, 409, 429].includes(result.status) ? result.status : 503,
              result.status === 409
                ? 'Esta resposta não recebe nota agora.'
                : result.status === 404 || result.status === 403
                  ? 'Não encontramos esta resposta.'
                  : 'Não deu para guardar a nota agora. Tente novamente.',
            )
          const parsed = ActivityAssessmentGradeSchema.safeParse(result.body)
          return parsed.success &&
            parsed.data.attemptId === attempt.data &&
            parsed.data.stepId === step.data
            ? reply(parsed.data)
            : failure(503, 'Não foi possível confirmar a nota.')
        } catch {
          request.signal.throwIfAborted()
          return failure(503, 'Não deu para guardar a nota agora. Tente novamente.')
        }
      },
    },
  }
}
