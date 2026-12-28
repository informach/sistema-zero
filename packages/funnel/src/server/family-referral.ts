import type { GatewayClient } from '../lib/gateway-client'

export async function activeFamilyReferral(
  gateway: Pick<GatewayClient, 'resolveReferralCode'>,
  code: string,
): Promise<boolean | null> {
  const { status, body } = await gateway.resolveReferralCode(code, null, 'family')
  if (status === 404) return false
  if (status !== 200 || !body || typeof body !== 'object') return null
  const record = body as Record<string, unknown>
  return (
    record.code === code &&
    record.ownerKind === 'ambassador' &&
    record.state === 'active' &&
    record.audience === 'kids'
  )
}
