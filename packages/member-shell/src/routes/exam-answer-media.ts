import 'server-only'
import {
  EXAM_DRAWING_MAX_INPUT_BYTES,
  EXAM_VOICE_CONTENT_TYPES,
  EXAM_VOICE_MAX_BYTES,
  EXAM_VOICE_MAX_SECONDS,
  EXAM_VOICE_MIN_SECONDS,
  type ExamAnswerOwner,
  type ExamVoiceFormat,
  examDrawingKey,
  examVoiceKey,
} from '@sistemazero/core/activity-interactions'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { audioFormatFromBytes } from '../lib/voice/transcription'
import {
  DesenhoInvalidoError,
  type DesenhoRefeito,
  refazerDesenhoDaAula,
} from '../server/lesson-drawing'
import { r2PresignGetUgc, r2PutObjectUgc } from '../server/r2'
import type { ActivitySession } from './activity-player'

/** Onde ficam o desenho e a fala da resposta: o bucket privado das criações, na pasta do perfil. */
export interface ExamAnswerMediaStorage {
  put(key: string, body: Uint8Array, contentType: string): Promise<void>
  /** Um link curto de leitura (o navegador nunca vê a chave). */
  link(key: string, contentType: string): Promise<string>
}

/** O link vale alguns minutos: a tela mostra o desenho ou toca a fala logo depois de ler. */
const LINK_SECONDS = 600

export const privateExamAnswerMediaStorage: ExamAnswerMediaStorage = {
  put: (key, body, contentType) =>
    r2PutObjectUgc({ key, body, contentType, cacheControl: 'private, no-store' }),
  link: (key, contentType) =>
    r2PresignGetUgc(key, {
      expiresInSeconds: LINK_SECONDS,
      responseContentType: contentType,
      responseCacheControl: 'private, no-store',
    }),
}

const headers = { 'Cache-Control': 'private, no-store' }
const fail = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status, headers })

type Params = { params: Promise<{ attemptId: string; stepId: string }> }

/**
 * O desenho e a fala da resposta explicada da prova (item c da 2ª fase da OBMEP do Inventor,
 * 18/12/2026): só a sessão da própria criança grava e lê. O arquivo vai para um lugar fixo da pasta
 * do perfil da sessão, por tentativa e passo (`creations/<perfil>/simulado/<tentativa>/<passo>/…`):
 * gravar de novo sobrescreve. Esta rota não fala com o Members: a resposta da criança leva a
 * referência (chave e medidas) no estado da questão, e o Members confere, ao gravar a resposta, que
 * a chave é da própria criança, da tentativa e do passo. O desenho é refeito no servidor (o mesmo
 * refazer do desenho das aulas); a fala só passa com o formato conferido pelos bytes.
 */
export function createExamAnswerMediaRoutes({
  session,
  storage = privateExamAnswerMediaStorage,
  refazer = refazerDesenhoDaAula,
}: {
  session: ActivitySession
  storage?: ExamAnswerMediaStorage
  refazer?: (bytes: Uint8Array) => Promise<DesenhoRefeito>
}) {
  async function owner(req: Request, ctx: Params, write: boolean) {
    const user = await session.getSession()
    if (!user) return fail(401, 'UNAUTHORIZED', 'Entre novamente para continuar.')
    if (user.status !== 'active' || user.kids?.kind !== 'student' || !user.activeProfile)
      return fail(403, 'STUDENT_SESSION_REQUIRED', 'A prova é feita pela criança.')
    if (write && user.act)
      return fail(403, 'READ_ONLY_SESSION', 'Esta sessão de suporte só consulta.')
    if (req.headers.get('x-sz-viewer') !== user.id)
      return fail(
        409,
        'VIEWER_CHANGED',
        'O perfil mudou. Abra esta página de novo para continuar no perfil atual.',
      )
    const { attemptId, stepId } = await ctx.params
    const attempt = IdentityUuidSchema.safeParse(attemptId)
    const step = IdentityUuidSchema.safeParse(stepId)
    if (!attempt.success || !step.success)
      return fail(400, 'VALIDATION_ERROR', 'Os dados enviados são inválidos.')
    return { profileId: user.id, attemptId: attempt.data, stepId: step.data } as ExamAnswerOwner
  }
  const tamanho = (req: Request, max: number) =>
    Number(req.headers.get('content-length') ?? 0) > max

  return {
    drawing: {
      PUT: async (req: Request, ctx: Params) => {
        const who = await owner(req, ctx, true)
        if (who instanceof Response) return who
        if (!req.headers.get('content-type')?.toLowerCase().startsWith('image/png'))
          return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'O desenho precisa ser um PNG.')
        const tooLarge = () =>
          fail(413, 'PAYLOAD_TOO_LARGE', 'O desenho passou do limite. Desenhe um pouco menos.')
        if (tamanho(req, EXAM_DRAWING_MAX_INPUT_BYTES)) return tooLarge()
        const bytes = new Uint8Array(await req.arrayBuffer())
        if (bytes.length > EXAM_DRAWING_MAX_INPUT_BYTES) return tooLarge()
        if (bytes.length === 0) return fail(400, 'VALIDATION_ERROR', 'O desenho está vazio.')
        let drawing: DesenhoRefeito
        try {
          drawing = await refazer(bytes)
        } catch (error) {
          if (error instanceof DesenhoInvalidoError) return fail(400, error.code, error.message)
          throw error
        }
        const key = examDrawingKey(who)
        try {
          await storage.put(key, drawing.buffer, 'image/png')
          return NextResponse.json(
            {
              drawing: { key, width: drawing.width, height: drawing.height, bytes: drawing.bytes },
              url: await storage.link(key, 'image/png'),
            },
            { headers },
          )
        } catch {
          return fail(503, 'MEDIA_UNAVAILABLE', 'Não foi possível guardar o desenho agora.')
        }
      },
      GET: async (req: Request, ctx: Params) => {
        const who = await owner(req, ctx, false)
        if (who instanceof Response) return who
        try {
          return NextResponse.json(
            { url: await storage.link(examDrawingKey(who), 'image/png') },
            { headers },
          )
        } catch {
          return fail(503, 'MEDIA_UNAVAILABLE', 'Não foi possível mostrar o desenho agora.')
        }
      },
    },
    voice: {
      PUT: async (req: Request, ctx: Params) => {
        const who = await owner(req, ctx, true)
        if (who instanceof Response) return who
        const seconds = Number(new URL(req.url).searchParams.get('segundos'))
        if (
          !Number.isFinite(seconds) ||
          seconds < EXAM_VOICE_MIN_SECONDS ||
          seconds > EXAM_VOICE_MAX_SECONDS + 1
        )
          return fail(400, 'VALIDATION_ERROR', 'A gravação precisa ter de 1 a 60 segundos.')
        const tooLarge = () =>
          fail(413, 'PAYLOAD_TOO_LARGE', 'A gravação ficou grande demais. Grave mais curto.')
        if (tamanho(req, EXAM_VOICE_MAX_BYTES)) return tooLarge()
        const bytes = new Uint8Array(await req.arrayBuffer())
        if (bytes.length > EXAM_VOICE_MAX_BYTES) return tooLarge()
        const format: ExamVoiceFormat | null = audioFormatFromBytes(bytes)
        if (!format) return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'Não reconheci esta gravação.')
        const key = examVoiceKey(who, format)
        const contentType = EXAM_VOICE_CONTENT_TYPES[format]
        try {
          await storage.put(key, bytes, contentType)
          return NextResponse.json(
            {
              voice: {
                key,
                seconds: Math.min(EXAM_VOICE_MAX_SECONDS, Math.round(seconds * 10) / 10),
                bytes: bytes.length,
              },
              url: await storage.link(key, contentType),
            },
            { headers },
          )
        } catch {
          return fail(503, 'MEDIA_UNAVAILABLE', 'Não foi possível guardar a gravação agora.')
        }
      },
      GET: async (req: Request, ctx: Params) => {
        const who = await owner(req, ctx, false)
        if (who instanceof Response) return who
        const format = new URL(req.url).searchParams.get('formato') as ExamVoiceFormat | null
        if (!format || !(format in EXAM_VOICE_CONTENT_TYPES))
          return fail(400, 'VALIDATION_ERROR', 'Formato inválido.')
        try {
          return NextResponse.json(
            {
              url: await storage.link(examVoiceKey(who, format), EXAM_VOICE_CONTENT_TYPES[format]),
            },
            { headers },
          )
        } catch {
          return fail(503, 'MEDIA_UNAVAILABLE', 'Não foi possível tocar a gravação agora.')
        }
      },
    },
  }
}
