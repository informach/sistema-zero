import {
  errorResponse,
  escolaCaller,
  gatewayCall,
  isRecord,
  isUuid,
  readBody,
  relay,
} from '@/server/space-bff'

export const dynamic = 'force-dynamic'

type Context = { params: Promise<{ id: string; acao: string }> }

/** A resposta vai até 8.000 caracteres (até 32 KB em UTF-8), com folga para o JSON. */
const MAX_REPLY_BYTES = 40 * 1024

/**
 * E-7: responder a um pedido de ajuda de uma oficina (`responder`) ou marcar como lido (`lida`).
 * Quem dá aula, a gestão e a coordenação chegam; quem pode ver a conversa é o Members, pela
 * delegação de agora na turma do encontro. O corpo leva só o id do recado e o texto.
 */
export async function POST(request: Request, context: Context) {
  const { id, acao } = await context.params
  if (!isUuid(id) || (acao !== 'responder' && acao !== 'lida'))
    return errorResponse('NOT_FOUND', 'Página não encontrada.', 404)
  const caller = await escolaCaller(['gestao', 'coordenacao', 'professor'])
  if (caller instanceof Response) return caller
  const path = `/members/school/workshop-help/${id.toLowerCase()}`
  if (acao === 'lida') return relay(await gatewayCall(`${path}/read`, { method: 'POST' }))
  const read = await readBody(request, MAX_REPLY_BYTES)
  if (!read.ok) return read.response
  const raw = read.body
  if (!isRecord(raw) || !isUuid(raw.id) || typeof raw.body !== 'string')
    return errorResponse('INVALID_INPUT', 'Escreva a resposta.', 400)
  return relay(
    await gatewayCall(`${path}/reply`, {
      method: 'POST',
      body: { id: raw.id.toLowerCase(), body: raw.body },
    }),
  )
}
