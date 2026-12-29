import {
  type CommunityAgreementCommand,
  CommunityAgreementCommandSchema,
  CommunityAgreementStateSchema,
} from '@sistemazero/core/community-agreements'
import { NextResponse } from 'next/server'
import type { GatewayResponse } from '../server/gateway'
/** Corpo fechado: sem sujeito, papel ou recibo fornecidos pelo navegador. */
export function createCommunityAgreementsRoutes(deps: {
  hub: {
    communityAgreementState(): Promise<GatewayResponse<unknown>>
    acceptCommunityAgreement(command: CommunityAgreementCommand): Promise<GatewayResponse<unknown>>
  }
  requireWritableSession: () => Promise<NextResponse | null>
}) {
  const response = (r: GatewayResponse<unknown>, expected?: CommunityAgreementCommand) => {
    const parsed = r.status === 200 ? CommunityAgreementStateSchema.safeParse(r.body) : null
    const receipt = parsed?.success ? parsed.data.receipt : null
    const mismatch =
      expected &&
      (!receipt ||
        receipt.operationId !== expected.operationId ||
        receipt.version !== expected.version ||
        receipt.documentHash !== expected.documentHash)
    if (parsed && (!parsed.success || mismatch))
      return NextResponse.json(
        {
          error: {
            code: 'COMMUNITY_AGREEMENTS_UNAVAILABLE',
            message: 'Não foi possível conferir os combinados agora.',
          },
        },
        { status: 502, headers: { 'cache-control': 'private, no-store' } },
      )
    return NextResponse.json(parsed?.success ? parsed.data : r.body, {
      status: r.status,
      headers: { 'cache-control': 'private, no-store' },
    })
  }
  return {
    GET: async () => response(await deps.hub.communityAgreementState()),
    POST: async (req: Request) => {
      const refusal = await deps.requireWritableSession()
      if (refusal) return refusal
      const command = CommunityAgreementCommandSchema.safeParse(await req.json().catch(() => null))
      if (!command.success)
        return NextResponse.json(
          { error: { code: 'INVALID_BODY', message: 'Aceite inválido.' } },
          { status: 400, headers: { 'cache-control': 'private, no-store' } },
        )
      return response(await deps.hub.acceptCommunityAgreement(command.data), command.data)
    },
  }
}
