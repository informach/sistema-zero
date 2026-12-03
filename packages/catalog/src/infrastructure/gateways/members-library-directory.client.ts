import {
  ActivityLibraryCommercialAnswerSchema,
  type ActivityLibraryCommercialQuery,
  ActivityLibraryCommercialQuerySchema,
  type ActivityLibraryCommercialSearch,
  ActivityLibraryCommercialSearchPageSchema,
  ActivityLibraryCommercialSearchSchema,
  activityLibraryCommercialIdentityText,
} from '@sistemazero/core/activity-library'
import { sha256Hex } from '@sistemazero/core/security'
import type {
  FamilyLibraryDirectory,
  QualifiedFamilyLibraryDirectory,
} from '../../domain/ports/family-library-directory.port'
import { FamilyLibrarySourceUnavailableError } from '../../domain/pricing/family-library-source.errors'

type Transport = (input: string, init: RequestInit) => Promise<Response>
/** Chamada direta privada: segredo de serviço do Members, sem cookies, ator humano ou fallback. */
export class MembersLibraryDirectoryHttpClient implements FamilyLibraryDirectory {
  constructor(
    private readonly options: { baseUrl?: string; internalToken?: string },
    private readonly clock: () => Date = () => new Date(),
    private readonly transport: Transport = fetch,
  ) {}
  async search(input: ActivityLibraryCommercialSearch) {
    const request = ActivityLibraryCommercialSearchSchema.parse(input),
      started = this.clock().getTime()
    let last = started
    const current = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(started) || !Number.isFinite(at) || at < last || at >= started + 2000)
        throw new FamilyLibrarySourceUnavailableError()
      last = at
      return at
    }
    try {
      if (
        !this.options.baseUrl ||
        !this.options.internalToken ||
        this.options.internalToken.trim().length < 16
      )
        throw new FamilyLibrarySourceUnavailableError()
      const response = await this.transport(
        new URL(
          '/members/internal/activity-libraries/commercial-search',
          this.options.baseUrl,
        ).toString(),
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': this.options.internalToken,
            'x-consumer-id': 'catalog',
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(Math.max(1, Math.ceil(started + 2000 - current()))),
          redirect: 'error',
        },
      )
      current()
      if (!response.ok) throw new FamilyLibrarySourceUnavailableError()
      const page = ActivityLibraryCommercialSearchPageSchema.parse(await response.json())
      current()
      if (JSON.stringify(page.request) !== JSON.stringify(request))
        throw new FamilyLibrarySourceUnavailableError()
      return page
    } catch {
      throw new FamilyLibrarySourceUnavailableError()
    }
  }
  async read(input: ActivityLibraryCommercialQuery): Promise<QualifiedFamilyLibraryDirectory> {
    const request = ActivityLibraryCommercialQuerySchema.parse(input),
      started = this.clock().getTime()
    let deadline = started + 2000,
      last = started,
      closed = false
    const assertCurrent = () => {
      if (closed) throw new FamilyLibrarySourceUnavailableError()
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < last || at >= deadline) {
        closed = true
        throw new FamilyLibrarySourceUnavailableError()
      }
      last = at
      return at
    }
    try {
      if (
        !Number.isFinite(started) ||
        !this.options.baseUrl ||
        !this.options.internalToken ||
        this.options.internalToken.trim().length < 16
      )
        throw new FamilyLibrarySourceUnavailableError()
      const url = new URL(
        '/members/internal/activity-libraries/commercial-directory',
        this.options.baseUrl,
      )
      const response = await this.transport(url.toString(), {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': this.options.internalToken,
          'x-consumer-id': 'catalog',
        },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(Math.max(1, Math.ceil(deadline - assertCurrent()))),
        redirect: 'error',
      })
      assertCurrent()
      if (!response.ok) throw new FamilyLibrarySourceUnavailableError()
      const parsed = ActivityLibraryCommercialAnswerSchema.safeParse(await response.json())
      const at = assertCurrent()
      if (!parsed.success) throw new FamilyLibrarySourceUnavailableError()
      const answer = parsed.data
      if (
        JSON.stringify(answer.request) !== JSON.stringify(request) ||
        Date.parse(answer.checkedAt) > at ||
        answer.entries.some(
          (entry) =>
            entry.library !== null &&
            entry.library.fingerprint !==
              sha256Hex(activityLibraryCommercialIdentityText(entry.library)),
        )
      )
        throw new FamilyLibrarySourceUnavailableError()
      deadline = Math.min(deadline, Date.parse(answer.validUntil))
      assertCurrent()
      return {
        answer,
        get deadline() {
          return deadline
        },
        assertCurrent,
      }
    } catch {
      closed = true
      throw new FamilyLibrarySourceUnavailableError()
    }
  }
}
