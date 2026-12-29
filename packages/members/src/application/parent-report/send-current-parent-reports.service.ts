import { randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations'
import type { Logger } from '@sistemazero/core/logging'
import {
  ParentReportAuthorizationRequestSchema,
  ParentReportCandidatePageSchema,
} from '@sistemazero/core/parent-report-delivery'
import {
  canonicalParentReportCommand,
  canonicalParentReportScope,
  ParentReportAcceptanceReceiptSchema,
  type ParentReportAcceptanceStatus,
  type ParentReportIntentLocator,
  parentReportIntentKey,
  parentReportWeekBounds,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { sha256Hex } from '@sistemazero/core/security'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { weeklyPeriodKey } from '../../domain/gamification/missions'
import { CurrentParentReportDelivery } from '../../domain/guardians/parent-report-delivery-context'
import { ParentReportDeliveryUnavailableError } from '../../domain/parent-controls/parent-report-delivery.errors'
import {
  ParentReportAcceptanceFailure,
  type ParentReportAcceptanceGateway,
} from '../../domain/ports/parent-report-acceptance.port'
import type { ParentReportDeliveryAuthority } from '../../domain/ports/parent-report-delivery-authority.port'
import type { ParentReportFactsReader } from '../../domain/ports/parent-report-facts-reader.port'
import { buildParentReportCommand } from './parent-report-command'

interface Group {
  guardianId: string
  profileIds: string[]
  overflow: boolean
}
export interface CurrentParentReportOptions {
  dow: number
  hour: number
  batchLimit?: number
  kidsUrl: string
  /** O app Família (`COMMUNITY_URL`), destino do link do resumo. */
  familiaUrl?: string
}
export interface ParentReportCycleResult {
  accepted: number
  recovered: number
  skipped: number
  pending: number
  failed: number
}

/** Prepared replacement. No generic sendEmail, financial enumeration, markSent, SID or DI here. */
export class SendCurrentParentReportsService {
  #options: CurrentParentReportOptions
  constructor(
    private readonly deps: {
      authority: ParentReportDeliveryAuthority
      facts: ParentReportFactsReader
      acceptance: ParentReportAcceptanceGateway
      clock: () => Date
      logger: Logger
      options: CurrentParentReportOptions
      id?: () => string
    },
  ) {
    this.#options = { ...deps.options }
    if (
      !Number.isInteger(this.#options.dow) ||
      this.#options.dow < 0 ||
      this.#options.dow > 6 ||
      !Number.isInteger(this.#options.hour) ||
      this.#options.hour < 0 ||
      this.#options.hour > 23 ||
      !Number.isSafeInteger(this.#options.batchLimit ?? 200) ||
      (this.#options.batchLimit ?? 200) < 1 ||
      !['http:', 'https:'].includes(new URL(this.#options.kidsUrl).protocol)
    )
      throw new Error('Configuração do relatório semanal inválida.')
  }
  isDue(now: Date) {
    const day = localDateSaoPaulo(now),
      monday = (value: number) => (value + 6) % 7,
      dow = monday(new Date(`${day}T00:00:00Z`).getUTCDay()),
      trigger = monday(this.#options.dow),
      hour = (now.getUTCHours() - 3 + 24) % 24
    return dow > trigger || (dow === trigger && hour >= this.#options.hour)
  }
  private currentWeek(weekKey: string) {
    const at = this.deps.clock()
    return (
      Number.isFinite(at.getTime()) &&
      this.isDue(at) &&
      weeklyPeriodKey(localDateSaoPaulo(at)) === weekKey
    )
  }
  private async *groups(): AsyncGenerator<Group> {
    let after: { guardianId: string; profileId: string } | null = null,
      group: Group | null = null
    const text = (value: { guardianId: string; profileId: string }) =>
      `${value.guardianId}:${value.profileId}`
    while (true) {
      const page = ParentReportCandidatePageSchema.parse(
        await this.deps.authority.candidates({
          purpose: 'weekly_parent_report_candidates_v1',
          after,
          limit: 100,
        }),
      )
      const previous = after
      if (previous && page.candidates.some((candidate) => text(candidate) <= text(previous)))
        throw new ParentReportDeliveryUnavailableError()
      for (const candidate of page.candidates) {
        if (group && group.guardianId !== candidate.guardianId) {
          yield group
          group = null
        }
        group ??= { guardianId: candidate.guardianId, profileIds: [], overflow: false }
        if (group.profileIds.length < 100) group.profileIds.push(candidate.profileId)
        else group.overflow = true
      }
      if (!page.nextCursor) {
        if (group) yield group
        return
      }
      if (!page.candidates.length || (after && text(page.nextCursor) <= text(after)))
        throw new ParentReportDeliveryUnavailableError()
      after = page.nextCursor
    }
  }
  private async qualify(group: Group) {
    const started = this.deps.clock().getTime(),
      request = ParentReportAuthorizationRequestSchema.parse({
        purpose: 'weekly_parent_report_v1',
        operationId: (this.deps.id ?? randomUUID)(),
        guardianId: group.guardianId,
        profileIds: group.profileIds,
        window: {
          checkedAt: new Date(started).toISOString(),
          validUntil: new Date(started + 2000).toISOString(),
        },
      }),
      frame = await this.deps.authority.authorize(request)
    return CurrentParentReportDelivery.capture({ frame, request, started, clock: this.deps.clock })
  }
  private status(locator: ParentReportIntentLocator, input: ParentReportAcceptanceStatus) {
    const end = parentReportWeekBounds(locator.weekKey).to
    if (input.admissionExpiresAt !== end) throw new ParentReportDeliveryUnavailableError()
    if (input.state !== 'accepted') return input.state
    const receipt = ParentReportAcceptanceReceiptSchema.parse(input)
    if (
      receipt.intentKey !== parentReportIntentKey(locator) ||
      canonicalJson(receipt.intent) !== canonicalJson(locator)
    )
      throw new ParentReportDeliveryUnavailableError()
    return 'accepted'
  }
  private async process(group: Group, weekKey: string, result: ParentReportCycleResult) {
    if (group.overflow) {
      result.pending++
      this.deps.logger.warn('parent_report.current_group_overflow', {
        weekKey,
        guardianId: group.guardianId,
        limit: 100,
      })
      return
    }
    try {
      if (!this.currentWeek(weekKey)) return
      const discovery = await this.qualify(group),
        recipient = discovery.recipient,
        locator = {
          guardian: {
            accountId: recipient.accountId,
            generationCreatedAt: recipient.generationCreatedAt,
          },
          weekKey,
        },
        existing = this.status(locator, await this.deps.acceptance.status(locator))
      if (existing === 'accepted') {
        result.skipped++
        return
      }
      if (existing === 'history_unavailable' || !this.currentWeek(weekKey)) {
        result.pending++
        return
      }
      // Fresh preparation window after status; the first facts read observes exactly this checkedAt.
      const current = await this.qualify(group),
        fresh = current.recipient
      if (
        fresh.accountId !== locator.guardian.accountId ||
        fresh.generationCreatedAt !== locator.guardian.generationCreatedAt
      )
        throw new ParentReportDeliveryUnavailableError()
      const observedAt = current.request.window.checkedAt,
        children = current.children,
        facts = await this.deps.facts.read(current, { observedAt })
      current.assertCurrent()
      facts.sourceWindow?.assertCurrent()
      if (facts.disabled) {
        result.skipped++
        return
      }
      const command = buildParentReportCommand({
        weekKey,
        observedAt,
        recipient: fresh,
        children,
        facts: facts.facts,
        games: facts.games,
        kidsUrl: this.#options.kidsUrl,
        familiaUrl: this.#options.familiaUrl,
      })
      current.assertCurrent()
      facts.sourceWindow?.assertCurrent()
      if (!this.currentWeek(weekKey)) {
        result.pending++
        return
      }
      const at = this.deps.clock().getTime()
      try {
        const receipt = await this.deps.acceptance.accept({
          operationId: (this.deps.id ?? randomUUID)(),
          command,
          window: {
            checkedAt: new Date(at).toISOString(),
            validUntil: new Date(
              Math.min(at + 2000, Date.parse(parentReportWeekBounds(weekKey).to)),
            ).toISOString(),
          },
        })
        this.status(locator, receipt)
        if (
          receipt.fingerprint !== sha256Hex(canonicalParentReportCommand(command)) ||
          receipt.scopeFingerprint !== sha256Hex(canonicalParentReportScope(command))
        )
          throw new ParentReportDeliveryUnavailableError()
        result.accepted++
      } catch (error) {
        if (
          error instanceof ParentReportAcceptanceFailure &&
          (error.reason === 'denied' || error.reason === 'closed')
        ) {
          result.pending++
          return
        }
        // UNKNOWN/conflict: another valid candidate may have won. Do not compare its hash with ours.
        const status = this.status(locator, await this.deps.acceptance.status(locator))
        if (status === 'accepted') result.recovered++
        else result.pending++
      }
    } catch {
      result.failed++
      this.deps.logger.warn('parent_report.current_group_unavailable', { weekKey })
    }
  }
  async runCycle(): Promise<ParentReportCycleResult> {
    const result = { accepted: 0, recovered: 0, skipped: 0, pending: 0, failed: 0 },
      at = this.deps.clock()
    if (!Number.isFinite(at.getTime()) || !this.isDue(at)) return result
    const weekKey = weeklyPeriodKey(localDateSaoPaulo(at)),
      batch: Group[] = []
    const flush = async () => {
      for (const group of batch) {
        if (!this.currentWeek(weekKey)) break
        await this.process(group, weekKey, result)
      }
      batch.length = 0
    }
    try {
      for await (const group of this.groups()) {
        if (!this.currentWeek(weekKey)) break
        batch.push(group)
        if (batch.length >= (this.#options.batchLimit ?? 200)) await flush()
      }
      await flush()
    } catch {
      result.failed++
      this.deps.logger.warn('parent_report.current_candidates_unavailable', { weekKey })
    }
    this.deps.logger.info('parent_report.current_cycle', { weekKey, ...result })
    return result
  }
}
