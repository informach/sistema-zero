import { paginaDeCriacoes } from '@/server/criar'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const headers = { 'Cache-Control': 'private, no-store' }
  const session = await getSession()
  if (!session || req.headers.get('x-sz-viewer') !== session.id)
    return new Response(null, { status: 403, headers })
  const query = new URL(req.url).searchParams
  const tipo = query.get('tipo'),
    cursor = query.get('cursor'),
    epoch = query.get('epoch')
  if (
    (tipo !== 'pinta' && tipo !== 'molda' && tipo !== 'estudio' && tipo !== 'sonora') ||
    !cursor ||
    cursor.length > 512 ||
    (epoch !== null && (tipo !== 'pinta' || !/^\d{1,24}$/.test(epoch)))
  )
    return new Response(null, { status: 400, headers })
  const pagina = await paginaDeCriacoes(tipo, session, { cursor, epoch })
  return pagina.state === 'ok'
    ? Response.json(pagina.value, { headers })
    : new Response(null, { status: 503, headers })
}
