import { NextResponse } from 'next/server'
import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { readPendingDecisions } from '@/server/pending-decisions'

// As decisões que esperam pelo responsável (Mesa da família): o número no menu e o Início.
export const GET = requireParentGateAccountOnly(async (request: Request) => {
  const result = await readPendingDecisions(request)
  const headers = { 'cache-control': 'private, no-store' }
  if (!result)
    return NextResponse.json(
      { error: { code: 'UNAVAILABLE', message: 'Não foi possível consultar as pendências.' } },
      { status: 503, headers },
    )
  return NextResponse.json(result, { headers })
})
