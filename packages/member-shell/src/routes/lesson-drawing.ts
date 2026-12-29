import { randomUUID } from 'node:crypto'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  LESSON_LEARNER_DRAWING_MAX_INPUT_BYTES,
  LessonLearnerDrawingReadSchema,
  type LessonLearnerDrawingResponse,
  LessonLearnerDrawingSavedSchema,
  type LessonLearnerDrawingStored,
  lessonLearnerDrawingKey,
  type ParentLessonDrawings,
  ParentLessonDrawingsStoredSchema,
} from '@sistemazero/core/learning/lesson-learner-notes'
import { NextResponse } from 'next/server'
import { isReadonlyImpersonation } from '../lib/act'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import {
  DesenhoInvalidoError,
  type DesenhoRefeito,
  refazerDesenhoDaAula,
} from '../server/lesson-drawing'
import { r2DeleteObjectUgc, r2PresignGetUgc, r2PutObjectUgc } from '../server/r2'
import type { SessionModule } from '../server/session'
import { createParentReportRoute } from './parent-report-source'

/** Onde fica o arquivo do desenho: o bucket privado das criações (o mesmo da voz do Zappy). */
export interface LessonDrawingStorage {
  put(key: string, body: Uint8Array): Promise<void>
  remove(key: string): Promise<void>
  /** Um link curto de leitura (o navegador nunca vê a chave). */
  link(key: string): Promise<string>
}

/** O link vale alguns minutos: a tela mostra a imagem logo depois de ler. */
const LINK_SECONDS = 600

export const privateLessonDrawingStorage: LessonDrawingStorage = {
  put: (key, body) =>
    r2PutObjectUgc({ key, body, contentType: 'image/png', cacheControl: 'private, no-store' }),
  remove: (key) => r2DeleteObjectUgc(key),
  link: (key) =>
    r2PresignGetUgc(key, {
      expiresInSeconds: LINK_SECONDS,
      responseContentType: 'image/png',
      responseCacheControl: 'private, no-store',
    }),
}

const headers = { 'Cache-Control': 'private, no-store' }
const fail = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status, headers })

async function view(
  storage: LessonDrawingStorage,
  lessonId: string,
  drawing: LessonLearnerDrawingStored | null,
): Promise<LessonLearnerDrawingResponse> {
  return {
    lessonId,
    drawing: drawing
      ? {
          kind: drawing.kind,
          url: await storage.link(drawing.key),
          width: drawing.width,
          height: drawing.height,
          updatedAt: drawing.updatedAt,
        }
      : null,
  }
}

/**
 * O desenho como resposta na aula (Explorador, 11/12/2026): o BFF da criança lê e grava.
 *
 * Gravar: o corpo é o PNG do quadro (`image/png`, até 512 KB). O BFF refaz a imagem
 * (`refazerDesenhoDaAula`), guarda no bucket privado na pasta do perfil da sessão
 * (`creations/<perfil>/aula-desenhos/<aula>/<id novo>.png`) e manda ao Members só a chave e as
 * medidas. O Members recusou: o arquivo novo é apagado. Aceitou: o anterior (`replacedKey`) é
 * apagado. A resposta traz um link curto, nunca a chave.
 */
export function createLessonDrawingRoutes({
  session,
  gateway,
  storage = privateLessonDrawingStorage,
  refazer = refazerDesenhoDaAula,
  newId = randomUUID,
}: {
  session: Pick<SessionModule, 'getSession'>
  gateway: { gatewayFetch: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  storage?: LessonDrawingStorage
  refazer?: (bytes: Uint8Array) => Promise<DesenhoRefeito>
  newId?: () => string
}) {
  async function viewer(req: Request, write: boolean) {
    const user = await session.getSession()
    if (!user) return fail(401, 'UNAUTHORIZED', 'Sessão expirada.')
    if (write && isReadonlyImpersonation(user))
      return fail(403, 'IMPERSONATION_READONLY', 'Sessão de suporte é somente-leitura.')
    if (user.status !== 'active') return fail(403, 'FORBIDDEN', 'Conta inativa.')
    if (req.headers.get('x-sz-viewer') !== user.id)
      return fail(
        409,
        'VIEWER_CHANGED',
        'O perfil mudou. Abra esta página de novo para continuar no perfil atual.',
      )
    return user
  }
  const lessonOf = async (ctx: { params: Promise<{ lessonId: string }> }) => {
    const parsed = IdentityUuidSchema.safeParse((await ctx.params).lessonId)
    return parsed.success ? parsed.data.toLowerCase() : null
  }
  const invalid = () => fail(400, 'VALIDATION_ERROR', 'Os dados enviados são inválidos.')
  const upstream = (result: GatewayResponse, message: string) =>
    NextResponse.json(result.body ?? { error: { code: 'UPSTREAM_ERROR', message } }, {
      status: result.status === 200 ? 502 : result.status,
      headers,
    })

  return {
    learningDrawing: {
      GET: async (req: Request, ctx: { params: Promise<{ lessonId: string }> }) => {
        const user = await viewer(req, false)
        if (user instanceof Response) return user
        const lessonId = await lessonOf(ctx)
        if (!lessonId) return invalid()
        const result = await gateway.gatewayFetch(
          `/members/lessons/${encodeURIComponent(lessonId)}/learner-drawing?kind=reflexao`,
          { method: 'GET', signal: req.signal },
        )
        if (result.status !== 200) return upstream(result, 'Não foi possível ler o desenho agora.')
        const read = LessonLearnerDrawingReadSchema.safeParse(result.body)
        if (!read.success || read.data.lessonId !== lessonId)
          return fail(502, 'UPSTREAM_ERROR', 'A leitura do desenho não foi confirmada.')
        try {
          return NextResponse.json(await view(storage, lessonId, read.data.drawing), { headers })
        } catch {
          return fail(503, 'DRAWING_UNAVAILABLE', 'Não foi possível mostrar o desenho agora.')
        }
      },
      PUT: async (req: Request, ctx: { params: Promise<{ lessonId: string }> }) => {
        const user = await viewer(req, true)
        if (user instanceof Response) return user
        const lessonId = await lessonOf(ctx)
        if (!lessonId) return invalid()
        if (!req.headers.get('content-type')?.toLowerCase().startsWith('image/png'))
          return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'O desenho precisa ser um PNG.')
        const tooLarge = () =>
          fail(413, 'PAYLOAD_TOO_LARGE', 'O desenho passou do limite. Desenhe um pouco menos.')
        if (Number(req.headers.get('content-length') ?? 0) > LESSON_LEARNER_DRAWING_MAX_INPUT_BYTES)
          return tooLarge()
        const bytes = new Uint8Array(await req.arrayBuffer())
        if (bytes.length > LESSON_LEARNER_DRAWING_MAX_INPUT_BYTES) return tooLarge()
        if (bytes.length === 0) return invalid()
        let drawing: DesenhoRefeito
        try {
          drawing = await refazer(bytes)
        } catch (error) {
          if (error instanceof DesenhoInvalidoError) return fail(400, error.code, error.message)
          throw error
        }
        const key = lessonLearnerDrawingKey(user.id, lessonId, newId())
        try {
          await storage.put(key, drawing.buffer)
        } catch {
          return fail(503, 'DRAWING_UNAVAILABLE', 'Não foi possível guardar o desenho agora.')
        }
        const result = await gateway
          .gatewayFetch(`/members/lessons/${encodeURIComponent(lessonId)}/learner-drawing`, {
            method: 'PUT',
            body: {
              kind: 'reflexao',
              key,
              width: drawing.width,
              height: drawing.height,
              bytes: drawing.bytes,
            },
            signal: req.signal,
          })
          .catch(() => null)
        const saved =
          result?.status === 200 ? LessonLearnerDrawingSavedSchema.safeParse(result.body) : null
        if (!saved?.success || saved.data.drawing.key !== key) {
          // O Members não guardou: o arquivo novo não fica solto na pasta da criança.
          await storage.remove(key).catch(() => {})
          return result && result.status !== 200
            ? upstream(result, 'Não foi possível guardar o desenho agora.')
            : fail(502, 'UPSTREAM_ERROR', 'O desenho não foi confirmado.')
        }
        if (saved.data.replacedKey)
          await storage.remove(saved.data.replacedKey).catch(() => {
            // O anterior fica na pasta do perfil, que a exclusão varre; a gravação valeu.
          })
        try {
          return NextResponse.json(await view(storage, lessonId, saved.data.drawing), { headers })
        } catch {
          return NextResponse.json({ lessonId, drawing: null }, { headers })
        }
      },
    },
  }
}

/**
 * Os desenhos da aula no acompanhamento do Família (11/12/2026), ao lado do "O que contou nas
 * aulas": a mesma sessão e o mesmo transporte; o Members manda a chave e o BFF a troca por um link
 * curto. Resposta de outro perfil, fora do contrato ou sem o link vira indisponível.
 */
export function createParentLessonDrawingsRoutes(
  session: Pick<SessionModule, 'getSession'>,
  gateway: (path: string, options: CallOpts) => Promise<GatewayResponse>,
  storage: Pick<LessonDrawingStorage, 'link'> = privateLessonDrawingStorage,
) {
  return createParentReportRoute(session, gateway, (params: { id: string }) => {
    const profile = IdentityUuidSchema.safeParse(params.id)
    if (!profile.success) return null
    return {
      path: `/members/parents/children/${profile.data}/lesson-drawings`,
      async parse(body: unknown): Promise<ParentLessonDrawings | null> {
        const parsed = ParentLessonDrawingsStoredSchema.safeParse(body)
        if (!parsed.success || parsed.data.profileId !== profile.data) return null
        try {
          return {
            profileId: parsed.data.profileId,
            drawings: await Promise.all(
              parsed.data.drawings.map(async ({ key, ...drawing }) => ({
                ...drawing,
                url: await storage.link(key),
              })),
            ),
          }
        } catch {
          return null
        }
      },
    }
  })
}
