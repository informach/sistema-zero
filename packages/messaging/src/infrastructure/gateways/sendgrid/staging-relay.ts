import { createHmac } from 'node:crypto'

// Destino fixo. Nenhum campo recebido do provedor pode definir o endereço do repasse.
const destination = 'https://api-gateway-staging-9fa3.up.railway.app/messaging/webhooks/sendgrid'
export const relaySignature = 'x-sz-sendgrid-relay'
export const relayTimestamp = 'x-sz-sendgrid-time'

export function signRelay(secret: string, timestamp: string, body: string): string {
  return createHmac('sha256', secret)
    .update('sendgrid-staging-v1\n')
    .update(timestamp)
    .update('\n')
    .update(body)
    .digest('hex')
}

export async function relayToStaging(
  events: Record<string, unknown>[],
  secret: string,
  now: Date,
): Promise<boolean> {
  const timestamp = String(Math.floor(now.getTime() / 1000))
  // O destinatário é resolvido pelo próprio banco da staging. Nunca encaminhar o lote bruto.
  const body = JSON.stringify(
    events.map((ev) => ({
      sz_environment: 'staging',
      sg_event_id: typeof ev.sg_event_id === 'string' ? ev.sg_event_id : undefined,
      sg_message_id: typeof ev.sg_message_id === 'string' ? ev.sg_message_id : undefined,
      event: typeof ev.event === 'string' ? ev.event : undefined,
      type: typeof ev.type === 'string' ? ev.type : undefined,
      timestamp: typeof ev.timestamp === 'number' ? ev.timestamp : undefined,
    })),
  )
  try {
    const response = await fetch(destination, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(3000),
      headers: {
        'content-type': 'application/json',
        [relayTimestamp]: timestamp,
        [relaySignature]: signRelay(secret, timestamp, body),
      },
      body,
    })
    if (!response.ok) return false
    const receipt = (await response.json()) as { relayed?: number }
    return receipt.relayed === events.length
  } catch {
    return false
  }
}
