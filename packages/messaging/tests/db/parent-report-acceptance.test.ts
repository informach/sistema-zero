import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import {
  ParentReportAcceptanceAuthoritySchema,
  ParentReportAcceptanceContextSchema,
  ParentReportAcceptRequestSchema,
  parentReportIntentKey,
  parentReportWeekBounds,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { eq, sql } from 'drizzle-orm'
import { parentReportAcceptanceFixture } from '../../../core/tests/fixtures/parent-report-acceptance'
import { AcceptParentReportService } from '../../src/application/parent-report/accept-parent-report.service'
import {
  parentReportFingerprints,
  parentReportMessageInput,
} from '../../src/application/parent-report/parent-report-command'
import { SendMessageService } from '../../src/application/send-message/send-message.service'
import { CreateSenderService } from '../../src/application/senders/sender-admin.service'
import { Message } from '../../src/domain/message/message.aggregate'
import { Template } from '../../src/domain/template/template.aggregate'
import type { DbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleMessageRepository } from '../../src/infrastructure/persistence/drizzle/message.repository'
import { messages, outbox } from '../../src/infrastructure/persistence/drizzle/schema'
import {
  InMemorySenderRepository,
  InMemorySuppressionRepository,
  InMemoryTemplateRepository,
} from '../fakes/in-memory'
import { openParentReportDatabase } from '../support/owned-parent-report-database'

const url = process.env.TEST_DATABASE_URL
if (process.env.MESSAGING_PARENT_REPORT_TEST_REQUIRED === '1' && !url)
  throw new Error('TEST_DATABASE_URL obrigatório para o aceite SQL.')
async function failure(task: Promise<unknown>) {
  try {
    await task
    return null
  } catch (error) {
    return error
  }
}
function sqlState(error: unknown): string | undefined {
  const seen = new Set<unknown>()
  let current = error
  while (current && typeof current === 'object' && !seen.has(current)) {
    seen.add(current)
    if ('code' in current && typeof current.code === 'string') return current.code
    current = 'cause' in current ? current.cause : null
  }
  return undefined
}
function currentRequest() {
  const now = new Date(),
    sp = new Date(now.getTime() - 3 * 3600000),
    monday = new Date(`${sp.toISOString().slice(0, 10)}T00:00:00Z`)
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7))
  const weekKey = `w:${monday.toISOString().slice(0, 10)}`,
    base = parentReportAcceptanceFixture()
  return ParentReportAcceptRequestSchema.parse({
    ...base,
    operationId: crypto.randomUUID(),
    window: {
      checkedAt: now.toISOString(),
      validUntil: new Date(now.getTime() + 2000).toISOString(),
    },
    command: {
      ...base.command,
      guardian: { ...base.command.guardian, accountId: crypto.randomUUID() },
      weekKey,
      report: { from: parentReportWeekBounds(weekKey).from, observedAt: now.toISOString() },
    },
  })
}

describe.skipIf(!url)(
  'Aceite semanal — banco GUID e migrations reais, fonte de autoridade dublê explícita',
  () => {
    let connection: DbConnection, repository: DrizzleMessageRepository
    beforeAll(async () => {
      if (!url) throw new Error('Banco local ausente.')
      connection = await openParentReportDatabase(url)
      repository = new DrizzleMessageRepository(connection.db)
    }, 60_000)
    afterAll(async () => {
      await connection?.close()
    }, 30_000)
    async function fixture() {
      const clock = { now: () => new Date() },
        templates = new InMemoryTemplateRepository(),
        senders = new InMemorySenderRepository(),
        suppressions = new InMemorySuppressionRepository()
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
      const preparation = new SendMessageService(
        templates,
        repository,
        senders,
        suppressions,
        clock,
        () => crypto.randomUUID(),
        5,
      )
      let calls = 0,
        available = true
      const service = new AcceptParentReportService({
        clock,
        repository,
        preparation,
        authority: {
          async authorize(request) {
            calls++
            if (!available) throw new Error('Fonte indisponível.')
            return ParentReportAcceptanceAuthoritySchema.parse({
              source: 'members-weekly-parent-report-acceptance-v1',
              request,
              result: { state: 'authorized', snapshotHash: '1'.repeat(64) },
              validUntil: request.window.validUntil,
            })
          },
        },
      })
      return {
        service,
        preparation,
        clock,
        templates,
        unavailable: () => {
          available = false
        },
        calls: () => calls,
      }
    }
    async function totals(key: string) {
      const rows = await connection.db
        .select()
        .from(messages)
        .where(eq(messages.idempotencyKey, key))
      const ids = rows.map((row) => row.id)
      const events = ids.length
        ? await connection.db
            .select()
            .from(outbox)
            .where(eq(outbox.aggregateId, ids[0] ?? ''))
        : []
      return { rows, events }
    }
    test('duas réplicas convergem para um Message/contexto/outbox; acceptedAt vem do DB, sem dados no evento', async () => {
      const f = await fixture(),
        request = currentRequest(),
        key = parentReportIntentKey(request.command)
      const receipts = await Promise.all([
        f.service.execute(request),
        f.service.execute({ ...request, operationId: crypto.randomUUID() }),
      ])
      expect(receipts[0]).toEqual(receipts[1])
      const { rows, events } = await totals(key)
      expect(rows.length).toBe(1)
      expect(events.length).toBe(1)
      const row = rows[0]
      if (!row) throw new Error('Message ausente.')
      const context = ParentReportAcceptanceContextSchema.parse(row.parentReportAcceptance)
      const [{ exists: existsInDb } = {}] = await connection.sql<
        { exists: boolean }[]
      >`select exists(select 1 from messaging.messages where id=${row.id}::uuid and parent_report_acceptance->>'acceptedAt'=${receipts[0]?.acceptedAt ?? ''}) as exists`
      expect(existsInDb).toBe(true)
      expect(context.fingerprint).toBe(receipts[0]?.fingerprint)
      expect(JSON.stringify(events[0]?.payload)).not.toContain('Criança')
      expect(JSON.stringify(events[0]?.payload)).not.toContain('b@example.test')
    })
    test('ACK perdido e lease expirado conservam recibo; worker pode atualizar status, não conteúdo/contexto', async () => {
      const f = await fixture(),
        request = currentRequest(),
        first = await f.service.execute(request)
      f.unavailable()
      f.templates.store.clear()
      expect(await f.service.execute({ ...request, operationId: crypto.randomUUID() })).toEqual(
        first,
      )
      expect(f.calls()).toBe(1)
      const changed = {
        ...request.command,
        variables: { ...request.command.variables, resumo: 'Outro resumo' },
      }
      expect(await failure(f.service.execute({ ...request, command: changed }))).toMatchObject({
        code: 'IDEMPOTENCY_CONFLICT',
      })
      const original = await repository.findById(first.messageId)
      if (!original) throw new Error('Message ausente.')
      // Espera real só para provar UPDATE depois do prazo; não amplia lease nem timeout do contrato.
      await Bun.sleep(Math.max(0, Date.parse(request.window.validUntil) - Date.now() + 30))
      original.suppress({ reason: 'Retirada explícita sintética.', now: new Date() })
      await repository.update(original)
      expect((await repository.findById(first.messageId))?.status).toBe('SUPPRESSED')
      expect(
        await repository.findQualifiedWeekly({
          guardian: request.command.guardian,
          weekKey: request.command.weekKey,
        }),
      ).toEqual(first)
      const mutation = await failure(
        connection.db
          .update(messages)
          .set({ renderedBody: 'Alterado' })
          .where(eq(messages.id, first.messageId))
          .then(() => {}),
      )
      expect(sqlState(mutation)).toBe('23514')
      const senderMutation = await failure(
        connection.db
          .update(messages)
          .set({ senderId: crypto.randomUUID() })
          .where(eq(messages.id, first.messageId))
          .then(() => {}),
      )
      expect(sqlState(senderMutation)).toBe('23514')
      const clear = await failure(
        connection.db
          .update(messages)
          .set({ parentReportAcceptance: null })
          .where(eq(messages.id, first.messageId))
          .then(() => {}),
      )
      expect(sqlState(clear)).toBe('23514')
    })
    test('guarda diferida testemunha tempo passando DEPOIS do INSERT e reverte também outbox', async () => {
      await connection.sql.unsafe(
        `create function messaging.aaa_parent_report_test_delay() returns trigger language plpgsql as $$ begin perform pg_sleep(0.35); return new; end $$`,
      )
      await connection.sql.unsafe(
        `create constraint trigger aaa_parent_report_test_delay after insert on messaging.messages deferrable initially deferred for each row when(new.template_key='weekly-report') execute function messaging.aaa_parent_report_test_delay()`,
      )
      const request = currentRequest(),
        key = parentReportIntentKey(request.command),
        id = crypto.randomUUID(),
        hashes = parentReportFingerprints(request.command)
      const window = {
        checkedAt: request.window.checkedAt,
        validUntil: new Date(Date.parse(request.window.checkedAt) + 200).toISOString(),
      }
      const context = {
        schemaVersion: 1,
        purpose: 'weekly_parent_report_v2',
        intent: { guardian: request.command.guardian, weekKey: request.command.weekKey },
        intentKey: key,
        ...hashes,
        authorizationSnapshotHash: '1'.repeat(64),
        originalWindow: window,
        authorityValidUntil: window.validUntil,
        admissionExpiresAt: parentReportWeekBounds(request.command.weekKey).to,
      }
      let inserted = false,
        error: unknown
      try {
        await connection.db.transaction(async (tx) => {
          await tx.insert(messages).values({
            id,
            channel: 'email',
            templateKey: 'weekly-report',
            consumerId: 'members',
            idempotencyKey: key,
            recipientName: 'B atual',
            recipientEmail: 'b@example.test',
            variables: request.command.variables,
            renderedSubject: 'Resumo',
            renderedBody: 'Resumo',
            parentReportAcceptance: sql`${JSON.stringify(context)}::jsonb || jsonb_build_object('acceptedAt',to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))`,
          })
          await tx
            .insert(outbox)
            .values({ aggregateId: id, eventName: 'message.queued', payload: { messageId: id } })
          inserted = true
        })
      } catch (caught) {
        error = caught
      } finally {
        await connection.sql.unsafe(
          'drop trigger aaa_parent_report_test_delay on messaging.messages',
        )
        await connection.sql.unsafe('drop function messaging.aaa_parent_report_test_delay()')
      }
      expect(inserted).toBe(true)
      expect(sqlState(error)).toBe('23514')
      expect((await connection.db.select().from(messages).where(eq(messages.id, id))).length).toBe(
        0,
      )
      expect(
        (await connection.db.select().from(outbox).where(eq(outbox.aggregateId, id))).length,
      ).toBe(0)
    })
    test('espera no lock não aceita após prazo nem deixa efeito parcial', async () => {
      const f = await fixture(),
        request = currentRequest(),
        key = parentReportIntentKey(request.command)
      let release: () => void = () => {},
        ready: () => void = () => {}
      const released = new Promise<void>((resolve) => {
          release = resolve
        }),
        locked = new Promise<void>((resolve) => {
          ready = resolve
        })
      const holder = connection.sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(hashtextextended(${`messaging:weekly-parent-report:${key}`},0))`
        ready()
        await released
      })
      await locked
      let error: unknown
      try {
        error = await failure(f.service.execute(request))
      } finally {
        release()
        await holder
      }
      expect(error).toMatchObject({ code: 'PARENT_REPORT_ACCEPTANCE_UNAVAILABLE' })
      expect((await totals(key)).rows.length).toBe(0)
    })
    test('retencão curta não elimina recibo de admissão aberta; função SQL fecha no limite civil exato', async () => {
      const f = await fixture(),
        request = currentRequest(),
        receipt = await f.service.execute(request)
      const message = await repository.findById(receipt.messageId)
      if (!message) throw new Error('Message ausente.')
      message.suppress({ reason: 'Fixture terminal.', now: new Date() })
      await repository.update(message)
      const other = Message.create({
        id: crypto.randomUUID(),
        channel: 'whatsapp',
        templateKey: 'welcome',
        recipient: { name: 'Outro', phone: '5511999999999' },
        renderedBody: 'Outro',
        now: new Date(),
      })
      other.suppress({ reason: 'Fixture terminal.', now: new Date() })
      await repository.create(other)
      // Cutoff além das linhas torna ambas elegíveis por idade: só o aceite aberto é protegido.
      await repository.cleanup(new Date(Date.now() + 86400000))
      expect(await repository.findById(other.id)).toBeNull()
      expect((await repository.findById(receipt.messageId))?.id).toBe(receipt.messageId)
      const [row] = await connection.sql<{ before: boolean; at: boolean }[]>`select
      messaging.weekly_parent_report_admission_closed(parent_report_acceptance,${new Date(Date.parse(receipt.admissionExpiresAt) - 1).toISOString()}::timestamptz) as before,
      messaging.weekly_parent_report_admission_closed(parent_report_acceptance,${new Date(receipt.admissionExpiresAt).toISOString()}::timestamptz) as at
      from messaging.messages where id=${receipt.messageId}::uuid`
      expect(row).toEqual({ before: false, at: true })
    })
    test('metadado público não existe: INSERT genérico semanal sem contexto é recusado pelo próprio DB', async () => {
      const request = currentRequest(),
        id = crypto.randomUUID(),
        message = Message.create({
          ...parentReportMessageInput(request.command, parentReportIntentKey(request.command)),
          id,
          renderedSubject: 'Resumo',
          renderedBody: 'Resumo',
          now: new Date(),
        })
      const error = await failure(repository.create(message))
      expect(sqlState(error)).toBe('23514')
      expect((await connection.db.select().from(messages).where(eq(messages.id, id))).length).toBe(
        0,
      )
      expect(
        (await connection.db.select().from(outbox).where(eq(outbox.aggregateId, id))).length,
      ).toBe(0)
    })
  },
)
