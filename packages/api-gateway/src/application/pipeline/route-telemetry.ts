import { randomUUID } from 'node:crypto'
import type { Logger } from '@sistemazero/core/logging'
import type { GatewayContext } from './stage.port'

const opaqueIds = new WeakMap<GatewayContext, string>()
/** O cliente não escolhe um identificador que possa levar dados pessoais ao log protegido. */
export function telemetryRequestId(ctx: GatewayContext): string {
  if (ctx.route?.route.telemetry !== 'protected') return ctx.requestId
  let id = opaqueIds.get(ctx)
  if (!id) {
    id = randomUUID()
    opaqueIds.set(ctx, id)
  }
  return id
}
/** Política da rota inteira, nunca do corpo. Nenhuma mensagem/cause/campo arbitrário é repassado. */
export function routeTelemetryLogger(base: Logger, context: () => GatewayContext): Logger {
  const write = (level: keyof Logger, message: string, fields?: Record<string, unknown>) => {
    const ctx = context()
    if (ctx.route?.route.telemetry !== 'protected') {
      base[level](message, fields)
      return
    }
    base[level]('gateway.protected', {
      route: ctx.route.route.id,
      method: ctx.method,
      status: ctx.response?.status,
      latencyMs: Math.max(0, Date.now() - ctx.startedAt),
      requestId: telemetryRequestId(ctx),
    })
  }
  return {
    debug: (m, f) => write('debug', m, f),
    info: (m, f) => write('info', m, f),
    warn: (m, f) => write('warn', m, f),
    error: (m, f) => write('error', m, f),
  }
}
