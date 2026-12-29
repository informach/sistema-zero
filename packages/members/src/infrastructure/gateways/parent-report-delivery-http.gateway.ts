import { canonicalJson } from '@sistemazero/core/creations'
import { awaitWithSignal } from '@sistemazero/core/http'
import {
  canonicalParentReportAuthorization,
  ParentReportAuthorizationRequestSchema,
  ParentReportAuthorizationSchema,
  ParentReportCandidatePageSchema,
  ParentReportCandidatesQuerySchema,
} from '@sistemazero/core/parent-report-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { ParentReportDeliveryUnavailableError } from '../../domain/parent-controls/parent-report-delivery.errors'
import type { ParentReportDeliveryAuthority } from '../../domain/ports/parent-report-delivery-authority.port'

export function createParentReportDeliveryHttpGateway(options: {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (input: string | URL, init?: RequestInit) => Promise<Response>
}): ParentReportDeliveryAuthority {
  const send = async (
    path: string,
    body: unknown,
    window?: { checkedAt: string; validUntil: string },
  ) => {
    const started = options.clock().getTime(),
      deadline = Math.min(started + 2000, window ? Date.parse(window.validUntil) : Infinity)
    let last = started,
      closed = false
    const current = () => {
      const at = options.clock().getTime()
      if (
        closed ||
        !Number.isFinite(at) ||
        !Number.isFinite(started) ||
        at < last ||
        at >= deadline ||
        (window && Date.parse(window.checkedAt) > started)
      ) {
        closed = true
        throw new ParentReportDeliveryUnavailableError()
      }
      last = at
      return at
    }
    try {
      current()
      const token = options.internalToken?.trim()
      if (!options.baseUrl || !token) throw new ParentReportDeliveryUnavailableError()
      const url = new URL(path, options.baseUrl)
      if (!['http:', 'https:'].includes(url.protocol))
        throw new ParentReportDeliveryUnavailableError()
      const signal = AbortSignal.timeout(Math.max(1, deadline - current()))
      const response = await awaitWithSignal(
        () =>
          (options.fetchImpl ?? fetch)(url, {
            method: 'POST',
            cache: 'no-store',
            redirect: 'error',
            headers: {
              'content-type': 'application/json',
              'x-internal-token': token,
              'x-consumer-id': 'members',
            },
            body: JSON.stringify(body),
            signal,
          }),
        signal,
      )
      current()
      if (response.status !== 200) throw new ParentReportDeliveryUnavailableError()
      const result: unknown = await awaitWithSignal(() => response.json(), signal)
      current()
      return { result, current }
    } catch {
      closed = true
      throw new ParentReportDeliveryUnavailableError()
    }
  }
  return {
    async candidates(input) {
      try {
        const query = ParentReportCandidatesQuerySchema.parse(input),
          reply = await send('/auth/internal/parent-report-candidates', query),
          page = ParentReportCandidatePageSchema.parse(reply.result)
        const text = (key: { guardianId: string; profileId: string }) =>
          `${key.guardianId}:${key.profileId}`
        const after = query.after
        if (
          page.candidates.length > query.limit ||
          (after && page.candidates.some((key) => text(key) <= text(after)))
        )
          throw new ParentReportDeliveryUnavailableError()
        reply.current()
        return page
      } catch {
        throw new ParentReportDeliveryUnavailableError()
      }
    },
    async authorize(input) {
      try {
        const request = ParentReportAuthorizationRequestSchema.parse(input),
          reply = await send('/auth/internal/parent-report-authorization', request, request.window),
          frame = ParentReportAuthorizationSchema.parse(reply.result)
        if (
          canonicalJson(frame.request) !== canonicalJson(request) ||
          frame.snapshotHash !== sha256Hex(canonicalParentReportAuthorization(frame)) ||
          Date.parse(frame.validUntil) <= reply.current()
        )
          throw new ParentReportDeliveryUnavailableError()
        return frame
      } catch {
        throw new ParentReportDeliveryUnavailableError()
      }
    },
  }
}
