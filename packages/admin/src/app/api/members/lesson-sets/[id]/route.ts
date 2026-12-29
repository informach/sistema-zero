import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import {
  deleteLessonSet,
  getLessonSet,
  isLessonSetId,
  lessonSetNotFoundResponse,
  updateLessonSet,
} from '@/server/members'

type Ctx = { params: Promise<{ id: string }> }

/** Um conjunto de aulas (Famílias e Escolas, lote 18; equipe). Id fora do uuid: 404 sem ir ao gateway. */
export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params
  if (!isLessonSetId(id)) return forwardUpstream(lessonSetNotFoundResponse())
  return forwardUpstream(await getLessonSet(id))
}

/** Muda o conjunto e o estado (publicar, arquivar, voltar a usar). Admin. */
export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params
  if (!isLessonSetId(id)) return forwardUpstream(lessonSetNotFoundResponse())
  const json = await req.json().catch(() => null)
  return forwardUpstream(await updateLessonSet(id, json))
}

/** Apaga o rascunho (Admin). O 204 do members volta sem corpo (resposta 204 não pode ter corpo). */
export async function DELETE(_req: Request, { params }: Ctx) {
  const { id } = await params
  if (!isLessonSetId(id)) return forwardUpstream(lessonSetNotFoundResponse())
  const result = await deleteLessonSet(id)
  if (result.status === 204) return new NextResponse(null, { status: 204 })
  return forwardUpstream(result)
}
