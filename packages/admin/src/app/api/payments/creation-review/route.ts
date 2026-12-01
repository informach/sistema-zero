import { ProviderOperationsQuerySchema } from '@sistemazero/core/billing'
import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import { requireLocalAdminSession } from '@/server/local-admin-session'
import { getProviderOperations } from '@/server/provider-operations'

function done(response: NextResponse) {
  response.headers.set('cache-control', 'private, no-store')
  return response
}
export async function GET(request: Request) {
  const session = await requireLocalAdminSession('Sem permissão para consultar as conferências.', {
    allowStaff: true,
    signal: request.signal,
  })
  if (session instanceof NextResponse) return done(session)
  const search = new URL(request.url).searchParams
  const parsed = ProviderOperationsQuerySchema.safeParse(Object.fromEntries(search))
  if (
    !parsed.success ||
    [...new Set(search.keys())].some((key) => search.getAll(key).length !== 1)
  ) {
    return done(
      NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Filtro de conferências inválido.' } },
        { status: 400 },
      ),
    )
  }
  return done(forwardUpstream(await getProviderOperations(parsed.data, request.signal)))
}
