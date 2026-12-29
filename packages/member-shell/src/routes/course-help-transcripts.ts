import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  CourseHelpReceiptSchema,
  CourseHelpRequestSchema,
} from '@sistemazero/core/learning/course-help'
import { LessonTranscriptsSchema } from '@sistemazero/core/learning/lesson-transcripts'
import { NextResponse } from 'next/server'
import type { MembersClient } from '../server/clients'

/** O slug do curso como o Members grava (minúsculas, números e hífens). */
const COURSE_SLUG = /^[a-z0-9](?:[a-z0-9-]{0,198}[a-z0-9])?$/
const PRIVATE = { 'cache-control': 'private, no-store' }

const failure = (status: number, code: string, message: string) =>
  NextResponse.json({ error: { code, message } }, { status, headers: PRIVATE })

export interface CourseHelpTranscriptsDeps {
  members: Pick<MembersClient, 'getLessonTranscripts' | 'askCourseHelp'>
  /** A sessão de suporte somente leitura não escreve (403 antes do Members). */
  requireWritableSession: () => Promise<NextResponse | null>
}

/**
 * Mesa da família, lote 4 (16/12/2026): a transcrição dos vídeos da aula e a dúvida sobre o curso
 * inteiro, para a aula e o curso da área adulta.
 *
 * - `lessonTranscripts.GET`: lida sob demanda, com o mesmo acesso da leitura da aula. `?parents=1`
 *   lê o curso para pais (como a leitura da aula do Família). A resposta fora do contrato, ou de
 *   outra aula, vira 502: o navegador nunca recebe texto que não foi conferido.
 * - `courseHelp.POST`: a dúvida sem parte, que vira conversa nos Recados com o título do curso.
 */
export function createCourseHelpTranscriptsRoutes(deps: CourseHelpTranscriptsDeps) {
  const lessonTranscripts = {
    GET: async (req: Request, ctx: { params: Promise<{ slug: string; lessonId: string }> }) => {
      const { slug, lessonId } = await ctx.params
      const lesson = IdentityUuidSchema.safeParse(lessonId)
      if (!COURSE_SLUG.test(slug) || !lesson.success)
        return failure(404, 'NOT_FOUND', 'Aula não encontrada.')
      const parents = new URL(req.url).searchParams.get('parents') === '1'
      const { status, body } = await deps.members.getLessonTranscripts(
        slug,
        lesson.data,
        parents ? { parents: true } : undefined,
      )
      if (status !== 200) return NextResponse.json(body ?? {}, { status, headers: PRIVATE })
      const parsed = LessonTranscriptsSchema.safeParse(body)
      if (!parsed.success || parsed.data.lessonId !== lesson.data)
        return failure(502, 'UPSTREAM_CONTRACT', 'Não foi possível ler a transcrição agora.')
      return NextResponse.json(parsed.data, { status: 200, headers: PRIVATE })
    },
  }

  const courseHelp = {
    POST: async (req: Request, ctx: { params: Promise<{ slug: string }> }) => {
      const readonly = await deps.requireWritableSession()
      if (readonly) return readonly
      const { slug } = await ctx.params
      if (!COURSE_SLUG.test(slug)) return failure(404, 'NOT_FOUND', 'Curso não encontrado.')
      const parsed = CourseHelpRequestSchema.safeParse(await req.json().catch(() => null))
      if (!parsed.success) return failure(400, 'VALIDATION_ERROR', 'Escreva a sua dúvida.')
      const { status, body } = await deps.members.askCourseHelp(slug, parsed.data)
      if (status !== 200) return NextResponse.json(body ?? {}, { status, headers: PRIVATE })
      const receipt = CourseHelpReceiptSchema.safeParse(body)
      if (!receipt.success)
        return failure(502, 'UPSTREAM_CONTRACT', 'Não foi possível conferir o envio da dúvida.')
      return NextResponse.json(receipt.data, { status: 200, headers: PRIVATE })
    },
  }

  return { lessonTranscripts, courseHelp }
}
