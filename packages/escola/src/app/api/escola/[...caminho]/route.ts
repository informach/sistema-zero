import { dispatchSpaceRoute } from '@/server/space-routes'

export const dynamic = 'force-dynamic'

/**
 * As mutações das telas da gestão (A2) e do professor (A3): a tabela de `server/space-routes.ts` diz
 * o caminho no espaço da escola, quem a tela deixa chamar e os campos do corpo.
 */
type Context = { params: Promise<{ caminho: string[] }> }

async function handle(request: Request, context: Context) {
  const { caminho } = await context.params
  return dispatchSpaceRoute(request, caminho)
}

export const POST = handle
export const PUT = handle
export const PATCH = handle
export const DELETE = handle
