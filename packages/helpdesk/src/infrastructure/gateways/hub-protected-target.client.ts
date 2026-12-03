import { canonicalHmacMessage, signHmac } from '@sistemazero/core/security'
import { ProtectedHubTargetSourceSchema } from '@sistemazero/helpdesk-contracts/protected-reports'
import type { ProtectedHubTargetSourcePort } from '../../domain/ports/protected-hub-report.port'
import { ProtectedHubReportUnavailableError } from '../../domain/protected-report-errors'

export function createHubProtectedTargetClient(input: {
  gatewayUrl: string | undefined
  secret: string | undefined
  clock: () => Date
  fetchImpl?: (
    input: Parameters<typeof fetch>[0],
    init?: Parameters<typeof fetch>[1],
  ) => Promise<Response>
}): ProtectedHubTargetSourcePort {
  return {
    async read(request) {
      const started = input.clock().getTime(),
        jwtEnd = Date.parse(request.actor.sessionExpiresAt),
        outerEnd = Math.min(started + 2000, jwtEnd)
      if (!input.gatewayUrl || !input.secret || !Number.isFinite(started) || started >= outerEnd)
        throw new ProtectedHubReportUnavailableError()
      const path = '/hub/internal/protected-report-target',
        body = JSON.stringify(request),
        ts = Math.floor(Date.now() / 1000)
      const signature = signHmac(
        input.secret,
        canonicalHmacMessage({ method: 'POST', path, body }),
        ts,
      )
      const controller = new AbortController(),
        timer = setTimeout(() => controller.abort(), Math.max(1, outerEnd - started))
      try {
        const response = await (input.fetchImpl ?? fetch)(new URL(path, input.gatewayUrl), {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-consumer-id': 'helpdesk',
            'x-signature': `t=${ts},v1=${signature}`,
          },
          body,
          redirect: 'error',
          cache: 'no-store',
          signal: controller.signal,
        })
        if (response.status !== 200) throw new ProtectedHubReportUnavailableError()
        const source = ProtectedHubTargetSourceSchema.parse(await response.json())
        const checked = Date.parse(source.checkedAt),
          end = Date.parse(source.validUntil),
          validUntil = Math.min(outerEnd, end)
        if (
          JSON.stringify(source.request) !== JSON.stringify(request) ||
          source.evidence.target.kind !== request.target.kind ||
          source.evidence.target.id !== request.target.id ||
          (request.target.kind === 'thread' && source.evidence.threadId !== request.target.id) ||
          end <= checked ||
          end > checked + 2000 ||
          end > jwtEnd
        )
          throw new ProtectedHubReportUnavailableError()
        let last = started,
          closed = false
        const assertCurrent = () => {
          const at = input.clock().getTime()
          if (closed || !Number.isFinite(at) || at < last || at < checked || at >= validUntil) {
            closed = true
            throw new ProtectedHubReportUnavailableError()
          }
          last = at
          return at
        }
        assertCurrent()
        return { source, validUntil, assertCurrent }
      } catch {
        throw new ProtectedHubReportUnavailableError()
      } finally {
        clearTimeout(timer)
      }
    },
  }
}
