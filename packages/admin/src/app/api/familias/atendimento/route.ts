import { listTicketsOfEmail } from '@/server/families'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'

/** Os últimos chamados do Atendimento de um responsável, só assunto, estado e datas. */
export async function GET(request: Request) {
  const email = new URL(request.url).searchParams.get('email') ?? ''
  const result = forwardUpstream(await listTicketsOfEmail(email))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
