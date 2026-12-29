import { canonicalJson } from '@sistemazero/core/creations'
import { awaitWithSignal, readJsonBodyWithLimit } from '@sistemazero/core/http'
import {
  canonicalWeeklyParentReportGamesResponse,
  WEEKLY_PARENT_REPORT_GAMES_PATH,
  WeeklyParentReportGamesRequestSchema,
  WeeklyParentReportGamesResponseSchema,
} from '@sistemazero/core/hub-subject-report/weekly-parent'
import { canonicalHmacMessage, sha256Hex, signHmac } from '@sistemazero/core/security'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { ParentReportDeliveryUnavailableError } from '../../domain/parent-controls/parent-report-delivery.errors'
import {
  ParentReportGamesDependencyUnavailableError,
  type ParentReportGamesGateway,
} from '../../domain/ports/parent-report-games.port'

/** Dedicated Members key, exact purpose and cohort; no browser actor or shared webhook credential. */
export function createParentReportGamesGateway(options: {
  hubUrl: string | undefined
  hmacSecret: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}): ParentReportGamesGateway {
  return {
    async read(input, originalAssertCurrent) {
      const request = WeeklyParentReportGamesRequestSchema.parse(input),
        expected = canonicalJson(request)
      let last = Date.parse(request.window.checkedAt),
        deadline = Date.parse(request.window.validUntil),
        closed = false
      const current = () => {
        const at = options.clock().getTime()
        if (closed || !Number.isFinite(at) || at < last || at >= deadline) {
          closed = true
          throw new ParentReportDeliveryUnavailableError()
        }
        try {
          originalAssertCurrent()
        } catch {
          closed = true
          throw new ParentReportDeliveryUnavailableError()
        }
        last = at
        return at
      }
      try {
        current()
        if (!options.hubUrl?.trim() || !options.hmacSecret?.trim())
          throw new ParentReportGamesDependencyUnavailableError()
        const target = new URL(WEEKLY_PARENT_REPORT_GAMES_PATH, options.hubUrl)
        if (!['http:', 'https:'].includes(target.protocol))
          throw new ParentReportDeliveryUnavailableError()
        const body = JSON.stringify(request),
          timestamp = Math.floor(current() / 1000),
          signature = signHmac(
            options.hmacSecret,
            canonicalHmacMessage({ method: 'POST', path: target.pathname, body }),
            timestamp,
          ),
          signal = AbortSignal.timeout(Math.max(1, Math.floor(deadline - current())))
        let response: Response
        try {
          response = await awaitWithSignal(
            () =>
              (options.fetchImpl ?? fetch)(target, {
                method: 'POST',
                cache: 'no-store',
                redirect: 'error',
                signal,
                headers: {
                  'content-type': 'application/json',
                  'x-consumer-id': 'members',
                  'x-signature': `t=${timestamp},v1=${signature}`,
                },
                body,
              }),
            signal,
          )
        } catch {
          current()
          throw new ParentReportGamesDependencyUnavailableError()
        }
        current()
        if ([404, 429, 502, 503, 504].includes(response.status)) {
          await response.body?.cancel()
          throw new ParentReportGamesDependencyUnavailableError()
        }
        if (response.status === 403) {
          await response.body?.cancel()
          throw new AccessDeniedError(
            'O destinatário atual não pode consultar os jogos desta coorte.',
          )
        }
        if (response.status !== 200) {
          await response.body?.cancel()
          throw new ParentReportDeliveryUnavailableError()
        }
        const unknown: unknown = await readJsonBodyWithLimit(response, 2 * 1024 * 1024, signal),
          result = WeeklyParentReportGamesResponseSchema.parse(unknown)
        current()
        if (
          canonicalJson(result.request) !== expected ||
          result.snapshotHash !== sha256Hex(canonicalWeeklyParentReportGamesResponse(result))
        )
          throw new ParentReportDeliveryUnavailableError()
        deadline = Math.min(deadline, Date.parse(result.validUntil))
        current()
        return { response: result, assertCurrent: current }
      } catch (error) {
        closed = true
        if (
          error instanceof AccessDeniedError ||
          error instanceof ParentReportGamesDependencyUnavailableError
        )
          throw error
        throw new ParentReportDeliveryUnavailableError()
      }
    },
  }
}
