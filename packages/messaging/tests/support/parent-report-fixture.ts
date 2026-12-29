import {
  type ParentReportAcceptanceAuthorityRequest,
  ParentReportAcceptanceAuthoritySchema,
  ParentReportAcceptanceContextSchema,
  type ParentReportAcceptanceReceipt,
  ParentReportAcceptanceReceiptSchema,
  parentReportIntentKey,
  parentReportWeekBounds,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { parentReportAcceptanceFixture } from '../../../core/tests/fixtures/parent-report-acceptance'
import { AcceptParentReportService } from '../../src/application/parent-report/accept-parent-report.service'
import { SendMessageService } from '../../src/application/send-message/send-message.service'
import { CreateSenderService } from '../../src/application/senders/sender-admin.service'
import { ParentReportAcceptanceUnavailableError } from '../../src/domain/parent-report/errors'
import type { ParentReportAcceptanceRepository } from '../../src/domain/ports/parent-report-repository.port'
import { Template } from '../../src/domain/template/template.aggregate'
import {
  InMemoryMessageRepository,
  InMemorySenderRepository,
  InMemorySuppressionRepository,
  InMemoryTemplateRepository,
} from '../fakes/in-memory'

/** Apenas unidade: autoridade e persistência qualificada são dublês declarados, não aceite SQL/Auth. */
export async function parentReportServiceFixture() {
  const request = parentReportAcceptanceFixture()
  let at = Date.parse(request.window.checkedAt),
    sourceAvailable = true,
    allow = true,
    sourceCalls = 0,
    preparations = 0,
    lookups = 0,
    creates = 0
  let sourceEdit: (request: ParentReportAcceptanceAuthorityRequest) => void = () => {}
  let sourceDelay = () => {},
    prepareDelay = () => {}
  const clock = { now: () => new Date(at) },
    messages = new InMemoryMessageRepository(),
    templates = new InMemoryTemplateRepository(),
    senders = new InMemorySenderRepository(),
    receipts = new Map<string, ParentReportAcceptanceReceipt>()
  await templates.create(
    Template.create({
      id: crypto.randomUUID(),
      key: 'weekly-report',
      channel: 'email',
      name: 'Resumo',
      subject: 'Resumo',
      body: '{{resumo}}',
      variables: ['resumo'],
      now: clock.now(),
    }),
  )
  await new CreateSenderService(senders, clock, () => crypto.randomUUID()).execute({
    fromEmail: 'team@example.test',
    fromName: 'Equipe',
    isDefault: true,
  })
  const prepare = new SendMessageService(
    templates,
    messages,
    senders,
    new InMemorySuppressionRepository(),
    clock,
    () => crypto.randomUUID(),
    5,
  )
  const repository: ParentReportAcceptanceRepository = {
    async findQualifiedWeekly(locator) {
      lookups++
      return receipts.get(parentReportIntentKey(locator)) ?? null
    },
    async createQualifiedWeekly(message, q) {
      q.window.assertCurrent()
      const key = parentReportIntentKey(q.request.command),
        existing = receipts.get(key)
      if (existing) return existing
      const context = ParentReportAcceptanceContextSchema.parse({
        schemaVersion: 1,
        purpose: 'weekly_parent_report_v2',
        intent: { guardian: q.request.command.guardian, weekKey: q.request.command.weekKey },
        intentKey: key,
        fingerprint: q.fingerprint,
        scopeFingerprint: q.scopeFingerprint,
        authorizationSnapshotHash: q.authorizationSnapshotHash,
        originalWindow: q.request.window,
        authorityValidUntil: q.authorityValidUntil,
        admissionExpiresAt: parentReportWeekBounds(q.request.command.weekKey).to,
        acceptedAt: clock.now().toISOString(),
      })
      await messages.create(message)
      creates++
      const receipt = ParentReportAcceptanceReceiptSchema.parse({
        state: 'accepted',
        messageId: message.id,
        intent: context.intent,
        intentKey: key,
        fingerprint: context.fingerprint,
        scopeFingerprint: context.scopeFingerprint,
        acceptedAt: context.acceptedAt,
        admissionExpiresAt: context.admissionExpiresAt,
      })
      receipts.set(key, receipt)
      return receipt
    },
  }
  const service = new AcceptParentReportService({
    clock,
    repository,
    preparation: {
      async prepare(input) {
        preparations++
        prepareDelay()
        return prepare.prepare(input)
      },
    },
    authority: {
      async authorize(input) {
        sourceCalls++
        sourceDelay()
        sourceEdit(input)
        if (!sourceAvailable) throw new ParentReportAcceptanceUnavailableError()
        return ParentReportAcceptanceAuthoritySchema.parse({
          source: 'members-weekly-parent-report-acceptance-v1',
          request: input,
          result: allow
            ? { state: 'authorized', snapshotHash: '1'.repeat(64) }
            : { state: 'denied' },
          validUntil: input.window.validUntil,
        })
      },
    },
  })
  return {
    request,
    service,
    messages,
    receipts,
    clock,
    setAt: (value: string) => {
      at = Date.parse(value)
    },
    advance: (ms: number) => {
      at += ms
    },
    unavailable: () => {
      sourceAvailable = false
    },
    deny: () => {
      allow = false
    },
    expireDuringSource: () => {
      sourceDelay = () => {
        at += 2000
      }
    },
    expireDuringPreparation: () => {
      prepareDelay = () => {
        at += 2000
      }
    },
    changeEchoGeneration: () => {
      sourceEdit = (input) => {
        const child = input.command.children[0]
        if (!child) throw new Error('Fixture sem criança.')
        child.generationCreatedAt = '2026-07-01T12:00:00.654322Z'
      }
    },
    metrics: () => ({ sourceCalls, preparations, lookups, creates }),
  }
}
