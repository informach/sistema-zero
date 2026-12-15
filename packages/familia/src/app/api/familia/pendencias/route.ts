import { NextResponse } from 'next/server'
import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { readPendingDecisions } from '@/server/pending-decisions'

// As decisões que esperam pelo responsável (Mesa da família): o número no menu e o Início.
export const GET = requireParentGateAccountOnly(async (request: Request) =>
  NextResponse.json(await readPendingDecisions(request), {
    headers: { 'cache-control': 'private, no-store' },
  }),
)
