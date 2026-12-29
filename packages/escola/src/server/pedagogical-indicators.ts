import 'server-only'
import {
  PedagogicalContentOptionsSchema,
  PedagogicalContentQuerySchema,
  PedagogicalIndicatorFiltersSchema,
  PedagogicalIndicatorsSchema,
} from '@sistemazero/core/pedagogical-indicators'
import {
  errorResponse,
  escolaCaller,
  gatewayCall,
  isUuid,
  jsonResponse,
  relay,
  schoolPath,
} from './space-bff'
export async function pedagogicalIndicatorsRequest(
  request: Request,
  classId: string,
  contents = false,
) {
  const caller = await escolaCaller(['gestao', 'coordenacao', 'professor'])
  if (caller instanceof Response) return caller
  if (!isUuid(classId)) return errorResponse('INVALID_INPUT', 'Turma inválida.', 400)
  const params = new URL(request.url).searchParams
  if (new Set(params.keys()).size !== params.size)
    return errorResponse('INVALID_INPUT', 'Filtros repetidos.', 400)
  const parsed = (
    contents ? PedagogicalContentQuerySchema : PedagogicalIndicatorFiltersSchema
  ).safeParse(Object.fromEntries(params))
  if (!parsed.success)
    return errorResponse(
      'INVALID_INPUT',
      parsed.error.issues[0]?.message ?? 'Filtros inválidos.',
      400,
    )
  const query: Record<string, string> = {}
  for (const [key, value] of Object.entries(parsed.data))
    if (typeof value === 'string') query[key] = value
  const result = await gatewayCall(
    schoolPath(
      caller,
      `/classes/${classId.toLowerCase()}/pedagogical-${contents ? 'contents' : 'indicators'}`,
    ),
    { query },
  )
  if (result.status >= 400) return relay(result)
  const body = (contents ? PedagogicalContentOptionsSchema : PedagogicalIndicatorsSchema).safeParse(
    result.body,
  )
  if (!body.success || (!contents && 'scope' in body.data && body.data.scope !== 'class'))
    return errorResponse('UPSTREAM_CONTRACT', 'Os indicadores vieram fora do contrato.', 502)
  return jsonResponse(body.data)
}
