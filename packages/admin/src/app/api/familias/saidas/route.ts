import { FamilyEarlyExitRequestSchema } from '@sistemazero/core/commerce/family-order'
import { requestFamilyEarlyExit } from '@/server/families'
import { forwardUpstream } from '@/server/forward'

export async function POST(request: Request) {
  const parsed = FamilyEarlyExitRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success)
    return Response.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Conferência da saída inválida.' } },
      { status: 400 },
    )
  return forwardUpstream(await requestFamilyEarlyExit(parsed.data))
}
