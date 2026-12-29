import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { readPublicPortfolio } from '@/server/public-portfolio'
import { getSession } from '@/server/session'

export async function GET(request: Request, context: { params: Promise<{ profileId: string }> }) {
  const headers = { 'cache-control': 'private, no-store' }
  const session = await getSession()
  if (!session) return NextResponse.json({}, { status: 401, headers })
  if (
    request.headers.get('x-sz-viewer') !== session.id ||
    (session.kids && request.headers.get('x-sz-session') !== session.kids.sessionId)
  )
    return NextResponse.json({ error: { code: 'VIEWER_CHANGED' } }, { status: 409, headers })
  const { profileId } = await context.params
  const cursor = new URL(request.url).searchParams.get('cursor') ?? undefined
  if (!IdentityUuidSchema.safeParse(profileId).success || (cursor && cursor.length > 1024))
    return NextResponse.json({}, { status: 400, headers })
  try {
    const result = await readPublicPortfolio(profileId, cursor)
    return NextResponse.json(result.body, { status: result.status, headers })
  } catch {
    return NextResponse.json({}, { status: 503, headers })
  }
}
