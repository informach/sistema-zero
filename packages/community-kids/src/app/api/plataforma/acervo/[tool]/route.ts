import { NextResponse } from 'next/server'
import { COM_INDICE_NA_CONTA } from '@/lib/ferramentas-do-criar'
import { listOwnCreationIndex } from '@/server/own-creation-index'
import { getSession } from '@/server/session'

export async function GET(request: Request, context: { params: Promise<{ tool: string }> }) {
  const headers = { 'cache-control': 'private, no-store' }
  const session = await getSession()
  if (!session) return NextResponse.json({}, { status: 401, headers })
  if (
    request.headers.get('x-sz-viewer') !== session.id ||
    (session.kids && request.headers.get('x-sz-session') !== session.kids.sessionId)
  )
    return NextResponse.json({ error: { code: 'VIEWER_CHANGED' } }, { status: 409, headers })
  const { tool } = await context.params
  const rota = COM_INDICE_NA_CONTA.find((item) => item.rota === tool)?.rota
  if (!rota) return NextResponse.json({}, { status: 400, headers })
  const cursor = new URL(request.url).searchParams.get('cursor') ?? undefined
  if (cursor && cursor.length > 512) return NextResponse.json({}, { status: 400, headers })
  try {
    const result = await listOwnCreationIndex(rota, 24, cursor)
    return NextResponse.json(result.body, { status: result.status, headers })
  } catch {
    return NextResponse.json({ error: { code: 'ARCHIVE_UNAVAILABLE' } }, { status: 503, headers })
  }
}
