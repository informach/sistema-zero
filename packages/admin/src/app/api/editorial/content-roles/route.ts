import { getContentRoles, saveContentRoles } from '@/server/editorial'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

/** Quem faz e quem revisa um curso, trilha ou biblioteca. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams
  const result = forwardUpstream(
    await getContentRoles(params.get('targetKind') ?? '', params.get('targetId') ?? ''),
  )
  result.headers.set('cache-control', 'private, no-store')
  return result
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await saveContentRoles(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
