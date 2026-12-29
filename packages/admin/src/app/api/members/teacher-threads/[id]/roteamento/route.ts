import { getHelpRoute } from '@/server/help-routing'

type Ctx = { params: Promise<{ id: string }> }

/** P1-14: origem, destino e histórico do roteamento deste recado. */
export async function GET(_req: Request, { params }: Ctx) {
  return getHelpRoute((await params).id)
}
