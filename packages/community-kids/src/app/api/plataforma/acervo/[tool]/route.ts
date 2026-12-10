import { NextResponse } from 'next/server'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell'

export async function GET(request: Request, context: { params: Promise<{ tool: string }> }) {
  const session = await getSession()
  if (!session) return NextResponse.json({}, { status: 401 })
  if (request.headers.get('x-sz-viewer') !== session.id)
    return NextResponse.json({ error: { code: 'VIEWER_CHANGED' } }, { status: 409 })
  const { tool } = await context.params
  if (!['studio', 'pinta', 'molda'].includes(tool)) return NextResponse.json({}, { status: 400 })
  const response = await shell.routes.creationsList.GET(request, context)
  response.headers.set('cache-control', 'private, no-store')
  return response
}
