import { GuidePlanningSaveSchema } from '@sistemazero/core/pedagogical-planning'
import {
  errorResponse,
  escolaCaller,
  gatewayCall,
  isUuid,
  readBody,
  relay,
  schoolPath,
} from '@/server/space-bff'

const roles = ['gestao', 'coordenacao', 'professor'] as const
async function target(context: { params: Promise<{ id: string }> }) {
  const caller = await escolaCaller(roles)
  if (caller instanceof Response) return caller
  const { id } = await context.params
  if (!isUuid(id)) return errorResponse('INVALID_INPUT', 'Atividade inválida.', 400)
  return schoolPath(caller, `/activities/${id.toLowerCase()}/pedagogical-plan`)
}
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const path = await target(context)
  return path instanceof Response ? path : relay(await gatewayCall(path))
}
export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const path = await target(context)
  if (path instanceof Response) return path
  const body = await readBody(request, 64 * 1024)
  if (!body.ok) return body.response
  const parsed = GuidePlanningSaveSchema.safeParse(body.body)
  if (!parsed.success)
    return errorResponse(
      'INVALID_INPUT',
      parsed.error.issues[0]?.message ?? 'Planejamento inválido.',
      400,
    )
  return relay(await gatewayCall(path, { method: 'PUT', body: parsed.data }))
}
