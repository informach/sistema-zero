import { canonicalJson } from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  canonicalParentReportCommand,
  canonicalParentReportScope,
  PARENT_REPORT_ACCEPT_PATH,
  PARENT_REPORT_COMMAND_MAX_BODY_BYTES,
  PARENT_REPORT_STATUS_PATH,
  ParentReportAcceptanceReceiptSchema,
  ParentReportAcceptanceStatusSchema,
  ParentReportAcceptRequestSchema,
  ParentReportIntentLocatorSchema,
  parentReportIntentKey,
  parentReportWeekBounds,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { canonicalHmacMessage, sha256Hex, signHmac } from '@sistemazero/core/security'
import { z } from 'zod'
import {
  ParentReportAcceptanceFailure,
  type ParentReportAcceptanceGateway,
} from '../../domain/ports/parent-report-acceptance.port'

const errorBody = z.object({ error: z.object({ code: z.string() }) })
/** Members→Gateway HMAC only. The gateway alone owns Messaging's internal token. */
export function createParentReportAcceptanceHttpGateway(options: {
  gatewayUrl: string | undefined
  hmacSecret: string | undefined
  clock: () => Date
  fetchImpl?: (input: URL, init: RequestInit) => Promise<Response>
}): ParentReportAcceptanceGateway {
  async function post(
    path: typeof PARENT_REPORT_ACCEPT_PATH | typeof PARENT_REPORT_STATUS_PATH,
    body: unknown,
    expectedStatus: 200 | 202,
    window?: { checkedAt: string; validUntil: string },
  ) {
    const started = options.clock().getTime(),
      deadline = Math.min(started + 2000, window ? Date.parse(window.validUntil) : Infinity)
    let last = started
    const current = () => {
      const at = options.clock().getTime()
      if (
        !Number.isFinite(at) ||
        at < last ||
        at >= deadline ||
        (window && Date.parse(window.checkedAt) > started)
      )
        throw new ParentReportAcceptanceFailure('unavailable')
      last = at
      return at
    }
    try {
      current()
      if (!options.gatewayUrl?.trim() || !options.hmacSecret?.trim())
        throw new ParentReportAcceptanceFailure('unavailable')
      const target = new URL(path, options.gatewayUrl),
        rawBody = JSON.stringify(body)
      if (
        !['http:', 'https:'].includes(target.protocol) ||
        new TextEncoder().encode(rawBody).length > PARENT_REPORT_COMMAND_MAX_BODY_BYTES
      )
        throw new ParentReportAcceptanceFailure('unavailable')
      const ts = Math.floor(current() / 1000),
        message = canonicalHmacMessage({ method: 'POST', path, body: rawBody }),
        signature = signHmac(options.hmacSecret, message, ts),
        signal = AbortSignal.timeout(Math.max(1, deadline - current())),
        response = await awaitWithSignal(
          () =>
            (options.fetchImpl ?? fetch)(target, {
              method: 'POST',
              redirect: 'error',
              cache: 'no-store',
              body: rawBody,
              signal,
              headers: {
                'content-type': 'application/json',
                'x-consumer-id': 'members',
                'x-signature': `t=${ts},v1=${signature}`,
              },
            }),
          signal,
        )
      current()
      const text = await awaitWithSignal(() => response.text(), signal)
      current()
      if (text.length > 65536) throw new ParentReportAcceptanceFailure('unavailable')
      const output: unknown = JSON.parse(text)
      if (response.status !== expectedStatus) {
        const parsed = errorBody.safeParse(output),
          code = parsed.success ? parsed.data.error.code : null
        if (response.status === 403 && code === 'PARENT_REPORT_ACCEPTANCE_DENIED')
          throw new ParentReportAcceptanceFailure('denied')
        if (response.status === 409 && code === 'IDEMPOTENCY_CONFLICT')
          throw new ParentReportAcceptanceFailure('conflict')
        if (response.status === 410 && code === 'PARENT_REPORT_ADMISSION_CLOSED')
          throw new ParentReportAcceptanceFailure('closed')
        throw new ParentReportAcceptanceFailure('unavailable')
      }
      current()
      return { output, assertCurrent: current }
    } catch (error) {
      if (error instanceof ParentReportAcceptanceFailure) throw error
      throw new ParentReportAcceptanceFailure('unavailable')
    }
  }
  return {
    async accept(input) {
      try {
        const request = ParentReportAcceptRequestSchema.parse(input),
          reply = await post(PARENT_REPORT_ACCEPT_PATH, request, 202, request.window),
          receipt = ParentReportAcceptanceReceiptSchema.parse(reply.output)
        if (
          receipt.intentKey !== parentReportIntentKey(request.command) ||
          canonicalJson(receipt.intent) !==
            canonicalJson({
              guardian: request.command.guardian,
              weekKey: request.command.weekKey,
            }) ||
          receipt.fingerprint !== sha256Hex(canonicalParentReportCommand(request.command)) ||
          receipt.scopeFingerprint !== sha256Hex(canonicalParentReportScope(request.command))
        )
          throw new ParentReportAcceptanceFailure('unavailable')
        reply.assertCurrent()
        return receipt
      } catch (error) {
        if (error instanceof ParentReportAcceptanceFailure) throw error
        throw new ParentReportAcceptanceFailure('unavailable')
      }
    },
    async status(input) {
      try {
        const locator = ParentReportIntentLocatorSchema.parse(input),
          reply = await post(PARENT_REPORT_STATUS_PATH, locator, 200),
          result = ParentReportAcceptanceStatusSchema.parse(reply.output)
        if (result.admissionExpiresAt !== parentReportWeekBounds(locator.weekKey).to)
          throw new ParentReportAcceptanceFailure('unavailable')
        if (
          result.state === 'not_found' &&
          options.clock().getTime() >= Date.parse(result.admissionExpiresAt)
        )
          throw new ParentReportAcceptanceFailure('unavailable')
        if (
          result.state === 'accepted' &&
          (result.intentKey !== parentReportIntentKey(locator) ||
            canonicalJson(result.intent) !== canonicalJson(locator))
        )
          throw new ParentReportAcceptanceFailure('unavailable')
        reply.assertCurrent()
        return result
      } catch (error) {
        if (error instanceof ParentReportAcceptanceFailure) throw error
        throw new ParentReportAcceptanceFailure('unavailable')
      }
    },
  }
}
