import { NextResponse } from 'next/server'
import { courseReads } from '@/server/course-reads'

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const search = new URL(req.url).searchParams
  const lesson = search.get('aula')
  if (!lesson || !['1', '2', '3'].includes(search.get('video') ?? ''))
    return new Response(null, { status: 404 })
  const data = await courseReads.lesson(slug, lesson)
  const body = data.lesson.body
  if (data.lesson.status !== 200 || !body?.sections?.length)
    return new Response(null, { status: 404 })
  const videos = body.blocks.filter(
    (b) => (b.content as { kind?: string } | null)?.kind === 'video',
  )
  const video = videos[Number(search.get('video')) - 1]
  const part = video && body.sections.find((section) => section.blockIds.includes(video.id))
  const title = search.get('nome')
  if (
    !part ||
    !title ||
    !part.title.toLocaleLowerCase('pt-BR').includes(title.toLocaleLowerCase('pt-BR'))
  )
    return new Response(null, { status: 404 })
  return NextResponse.json(part.id, { headers: { 'cache-control': 'private, no-store' } })
}
