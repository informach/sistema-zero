import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { forwardUpstream } from '@/server/forward'
import { gatewayFetch } from '@/server/gateway'

const command = z.strictObject({
  scope: z.literal('homologation'),
  revisionIds: z.array(IdentityUuidSchema).length(4),
})
const sandbox = z.object({ available: z.literal(true), environment: z.literal('sandbox') })

export async function POST(request: Request) {
  const headers = { 'cache-control': 'private, no-store' }
  if (process.env.RAILWAY_ENVIRONMENT_ID !== 'f634cff6-aafb-4804-8b69-172fad4e946e')
    return new Response(null, { status: 404, headers })
  const body = command.safeParse(await request.json().catch(() => null))
  if (!body.success || new Set(body.data.revisionIds).size !== 4)
    return new Response(null, { status: 400, headers })
  const mode = await gatewayFetch('/payments/my/card-config')
  if (mode.status !== 200 || !sandbox.safeParse(mode.body).success)
    return Response.json(
      {
        error: {
          code: 'SANDBOX_REQUIRED',
          message: 'Não foi possível confirmar o sandbox de pagamentos.',
        },
      },
      { status: 409, headers },
    )
  const result = forwardUpstream(
    await gatewayFetch('/catalog/admin/family-prices/activate-staging', {
      method: 'POST',
      body: body.data,
    }),
  )
  result.headers.set('cache-control', 'private, no-store')
  return result
}
