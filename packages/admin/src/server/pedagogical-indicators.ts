import 'server-only'
import {
  PedagogicalContentOptionsSchema,
  PedagogicalContentQuerySchema,
  PedagogicalIndicatorFiltersSchema,
  PedagogicalIndicatorsSchema,
} from '@sistemazero/core/pedagogical-indicators'
import { canAccessSection } from '@/components/admin/nav'
import { isAdminRole } from '@/lib/types'
import { forwardUpstream } from './forward'
import { gatewayFetch } from './gateway'
import { testAccountIds } from './learning-indicators'
import { getSession } from './session'

const headers = { 'cache-control': 'private, no-store' }
export async function pedagogicalIndicatorsRequest(request: Request, contents = false) {
  const session = await getSession()
  if (
    !session ||
    !isAdminRole(session.role) ||
    !canAccessSection(session.role, '/admin/indicadores')
  )
    return Response.json(
      { error: { message: 'Entre com a conta autorizada da equipe.' } },
      { status: session ? 403 : 401, headers },
    )
  const params = new URL(request.url).searchParams
  if (new Set(params.keys()).size !== params.size)
    return Response.json({ error: { message: 'Filtros repetidos.' } }, { status: 400, headers })
  const parsed = (
    contents ? PedagogicalContentQuerySchema : PedagogicalIndicatorFiltersSchema
  ).safeParse(Object.fromEntries(params))
  if (!parsed.success)
    return Response.json(
      { error: { message: parsed.error.issues[0]?.message ?? 'Filtros inválidos.' } },
      { status: 400, headers },
    )
  const query: Record<string, string> = {}
  for (const [key, value] of Object.entries(parsed.data))
    if (typeof value === 'string') query[key] = value
  if (!contents && session.role !== 'professor') {
    const excluded = await testAccountIds()
    if ('error' in excluded)
      return Response.json({ error: { message: excluded.error } }, { status: 503, headers })
    if (excluded.ids.length) query.excludeAccountIds = excluded.ids.join(',')
  }
  const response = await gatewayFetch(
    `/members/admin/indicators/pedagogical${contents ? '/contents' : ''}`,
    { query },
  )
  if (response.status >= 400) {
    const result = forwardUpstream(response)
    result.headers.set('cache-control', 'private, no-store')
    return result
  }
  const result = (
    contents ? PedagogicalContentOptionsSchema : PedagogicalIndicatorsSchema
  ).safeParse(response.body)
  if (
    !result.success ||
    (!contents &&
      'scope' in result.data &&
      result.data.scope !== (session.role === 'professor' ? 'courses' : 'platform'))
  )
    return Response.json(
      { error: { message: 'Os indicadores vieram fora do contrato.' } },
      { status: 502, headers },
    )
  return Response.json(result.data, { headers })
}
