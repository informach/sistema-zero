import { PedagogicalObservationSaveSchema } from '@sistemazero/core/pedagogical-observations'
import {
  errorResponse,
  escolaCaller,
  gatewayCall,
  isUuid,
  readBody,
  relay,
  schoolPath,
} from '@/server/space-bff'

type Context = { params: Promise<{ id: string; matricula: string }> }
async function target(context: Context) {
  const caller = await escolaCaller(['gestao', 'coordenacao', 'professor'])
  if (caller instanceof Response) return caller
  const { id, matricula } = await context.params
  if (!isUuid(id) || !isUuid(matricula))
    return errorResponse('INVALID_INPUT', 'Atividade ou aluno inválido.', 400)
  return schoolPath(
    caller,
    `/activities/${id.toLowerCase()}/threads/${matricula.toLowerCase()}/observations`,
  )
}
export async function GET(_request: Request, context: Context) {
  const path = await target(context)
  return path instanceof Response ? path : relay(await gatewayCall(path))
}
export async function POST(request: Request, context: Context) {
  const path = await target(context)
  if (path instanceof Response) return path
  const raw = await readBody(request, 64 * 1024)
  if (!raw.ok) return raw.response
  const command = PedagogicalObservationSaveSchema.safeParse(raw.body)
  if (!command.success)
    return errorResponse(
      'INVALID_INPUT',
      command.error.issues[0]?.message ?? 'Revise a observação.',
      400,
    )
  return relay(await gatewayCall(path, { method: 'POST', body: command.data }))
}
