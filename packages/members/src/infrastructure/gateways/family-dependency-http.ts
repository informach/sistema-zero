import { type AuthorityWindow, createAuthorityWindow } from '@sistemazero/core/contracts'
import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import type { z } from 'zod'
import { FamilyDependencyUnavailableError } from '../../domain/access-rights/family-dependency.errors'
import { canonicalJson } from '../../domain/shared/stable-json'

export type FamilyDependencyGatewayOptions = {
  baseUrl: string | undefined
  internalToken: string | undefined
  clock: () => Date
  fetchImpl?: (url: URL, init: RequestInit) => Promise<Response>
}

/** Shared private transport: fixed path, bounded body, exact request and original window. */
export async function postFamilyDependencyFrame<
  Request extends { window: AuthorityWindow },
  Frame extends { request: Request; validUntil: string },
>(
  options: FamilyDependencyGatewayOptions,
  path: string,
  input: unknown,
  requestSchema: z.ZodType<Request>,
  responseSchema: z.ZodType<Frame>,
  callerSignal?: AbortSignal,
): Promise<Frame> {
  try {
    const request = requestSchema.parse(input)
    const window = createAuthorityWindow({
      clock: options.clock,
      parent: request.window,
      unavailable: () => new FamilyDependencyUnavailableError(),
    })
    const current = () => {
      callerSignal?.throwIfAborted()
      return window.current()
    }
    current()
    if (!options.baseUrl?.trim() || !options.internalToken?.trim())
      throw new FamilyDependencyUnavailableError()
    const url = new URL(path, options.baseUrl)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
      throw new FamilyDependencyUnavailableError()
    const timeout = AbortSignal.timeout(window.remainingMs())
    const signal = callerSignal ? AbortSignal.any([callerSignal, timeout]) : timeout
    const response = await (options.fetchImpl ?? fetch)(url, {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      headers: {
        'content-type': 'application/json',
        'x-internal-token': options.internalToken,
        'x-consumer-id': 'members',
      },
      body: JSON.stringify(request),
      signal,
    })
    current()
    if (response.status !== 200) throw new FamilyDependencyUnavailableError()
    const frame = responseSchema.parse(await readJsonBodyWithLimit(response, 64 * 1024, signal))
    if (canonicalJson(frame.request) !== canonicalJson(request))
      throw new FamilyDependencyUnavailableError()
    window.narrowFrame({ checkedAt: request.window.checkedAt, validUntil: frame.validUntil })
    current()
    return frame
  } catch {
    throw new FamilyDependencyUnavailableError()
  }
}
