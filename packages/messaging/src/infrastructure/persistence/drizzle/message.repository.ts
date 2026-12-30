import {
  ParentReportAcceptanceContextSchema,
  type ParentReportAcceptanceReceipt,
  ParentReportAcceptanceReceiptSchema,
  type ParentReportIntentLocator,
  ParentReportIntentLocatorSchema,
  parentReportIntentKey,
  parentReportWeekBounds,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { and, asc, count, desc, eq, inArray, lt, lte, type SQL, sql } from 'drizzle-orm'
import {
  parentReportFingerprints,
  parentReportMessageInput,
} from '../../../application/parent-report/parent-report-command'
import { assertSameMessageIntent } from '../../../application/send-message/message-intent'
import { Message, type MessageProps } from '../../../domain/message/message.aggregate'
import { IdempotencyConflictError } from '../../../domain/message/message.errors'
import { ParentReportAcceptanceUnavailableError } from '../../../domain/parent-report/errors'
import { type Clock, systemClock } from '../../../domain/ports/clock.port'
import type {
  ListMessagesQuery,
  MessageRepository,
} from '../../../domain/ports/message-repository.port'
import type {
  ParentReportAcceptanceRepository,
  ParentReportQualification,
} from '../../../domain/ports/parent-report-repository.port'
import { ValidationError } from '../../../domain/shared/errors'
import { PG_CHANNELS } from './channels'
import { ConcurrencyConflictError } from './concurrency.error'
import type { Database } from './db'
import { messages, outbox } from './schema'

/**
 * 23505 (unique_violation) com tolerância a envelopamento: drizzle ≥0.44 embrulha
 * o erro do driver em `DrizzleQueryError` com o original em `cause` — checar só o
 * topo deixaria a corrida de idempotência virar 500 em vez do caminho idempotente.
 * Caminha a cadeia de `cause` (com teto). Espelha o auth.
 */
function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    if ((current as { code?: unknown }).code === '23505') return true
    current = (current as { cause?: unknown }).cause
  }
  return false
}

type MessageRow = typeof messages.$inferSelect

function toRow(message: Message): typeof messages.$inferInsert {
  const s = message.state
  return {
    id: message.id,
    channel: s.channel,
    templateKey: s.templateKey,
    templateId: s.templateId,
    recipientName: s.recipient.name,
    recipientEmail: s.recipient.email,
    recipientPhone: s.recipient.phone,
    variables: s.variables,
    attachments: s.attachments,
    renderedSubject: s.renderedSubject,
    renderedBody: s.renderedBody,
    senderId: s.senderId,
    laneId: s.laneId,
    priority: s.priority,
    status: s.status,
    providerMessageId: s.providerMessageId,
    failureReason: s.failureReason,
    failureCode: s.failureCode,
    scheduledAt: s.scheduledAt,
    nextAttemptAt: s.nextAttemptAt,
    attempts: s.attempts,
    maxAttempts: s.maxAttempts,
    consumerId: s.consumerId,
    idempotencyKey: s.idempotencyKey,
    version: s.version,
    createdAt: s.createdAt,
    sentAt: s.sentAt,
    deliveredAt: s.deliveredAt,
    readAt: s.readAt,
    terminalAt: s.terminalAt,
  }
}

function toAggregate(row: MessageRow): Message {
  const props: MessageProps = {
    channel: row.channel,
    templateKey: row.templateKey,
    templateId: row.templateId,
    recipient: { name: row.recipientName, email: row.recipientEmail, phone: row.recipientPhone },
    variables: row.variables,
    attachments: row.attachments,
    renderedSubject: row.renderedSubject,
    renderedBody: row.renderedBody,
    senderId: row.senderId,
    laneId: row.laneId,
    priority: row.priority,
    status: row.status,
    providerMessageId: row.providerMessageId,
    failureReason: row.failureReason,
    failureCode: row.failureCode,
    scheduledAt: row.scheduledAt,
    nextAttemptAt: row.nextAttemptAt,
    attempts: row.attempts,
    maxAttempts: row.maxAttempts,
    consumerId: row.consumerId,
    idempotencyKey: row.idempotencyKey,
    version: row.version,
    createdAt: row.createdAt,
    sentAt: row.sentAt,
    deliveredAt: row.deliveredAt,
    readAt: row.readAt,
    terminalAt: row.terminalAt,
  }
  return Message.fromState(row.id, props)
}

export class DrizzleMessageRepository
  implements MessageRepository, ParentReportAcceptanceRepository
{
  constructor(
    private readonly db: Database,
    private readonly clock: Clock = systemClock,
    private readonly whatsappTestRecipient?: string,
  ) {}

  private qualifiedReceipt(
    row: { id: string; parentReportAcceptance: unknown },
    expectedKey: string,
  ): ParentReportAcceptanceReceipt {
    const context = ParentReportAcceptanceContextSchema.safeParse(row.parentReportAcceptance)
    if (!context.success) throw new ParentReportAcceptanceUnavailableError()
    if (context.data.intentKey !== expectedKey) throw new ParentReportAcceptanceUnavailableError()
    return ParentReportAcceptanceReceiptSchema.parse({
      state: 'accepted',
      messageId: row.id,
      intent: context.data.intent,
      intentKey: context.data.intentKey,
      fingerprint: context.data.fingerprint,
      scopeFingerprint: context.data.scopeFingerprint,
      acceptedAt: context.data.acceptedAt,
      admissionExpiresAt: context.data.admissionExpiresAt,
    })
  }

  async findQualifiedWeekly(
    input: ParentReportIntentLocator,
  ): Promise<ParentReportAcceptanceReceipt | null> {
    const locator = ParentReportIntentLocatorSchema.parse(input),
      key = parentReportIntentKey(locator)
    const start = this.clock.now().getTime(),
      deadline = start + 2000
    let last = start,
      closed = false
    const current = () => {
      const at = this.clock.now().getTime()
      if (closed || !Number.isFinite(at) || at < last || at >= deadline) {
        closed = true
        throw new ParentReportAcceptanceUnavailableError()
      }
      last = at
      return at
    }
    try {
      const found = await this.db.transaction(
        async (tx) => {
          const ms = `${Math.max(1, Math.floor(deadline - current()))}ms`
          await tx.execute(
            sql`select set_config('statement_timeout',${ms},true),set_config('lock_timeout',${ms},true)`,
          )
          current()
          const [row] = await tx
            .select({ id: messages.id, parentReportAcceptance: messages.parentReportAcceptance })
            .from(messages)
            .where(and(eq(messages.consumerId, 'members'), eq(messages.idempotencyKey, key)))
            .limit(1)
          current()
          return row ? this.qualifiedReceipt(row, key) : null
        },
        { isolationLevel: 'read committed', accessMode: 'read only' },
      )
      current()
      return found
    } catch {
      closed = true
      throw new ParentReportAcceptanceUnavailableError()
    }
  }

  async createQualifiedWeekly(
    message: Message,
    qualification: ParentReportQualification,
  ): Promise<ParentReportAcceptanceReceipt> {
    const { request, window } = qualification,
      command = request.command,
      key = parentReportIntentKey(command)
    const hashes = parentReportFingerprints(command)
    if (
      hashes.fingerprint !== qualification.fingerprint ||
      hashes.scopeFingerprint !== qualification.scopeFingerprint
    )
      throw new ParentReportAcceptanceUnavailableError()
    assertSameMessageIntent(message, parentReportMessageInput(command, key))
    if (
      message.state.consumerId !== 'members' ||
      message.state.idempotencyKey !== key ||
      message.state.channel !== 'email' ||
      message.state.templateKey !== 'weekly-report'
    )
      throw new ParentReportAcceptanceUnavailableError()
    try {
      return await this.db.transaction(async (tx) => {
        const beforeSql = async () => {
          const ms = `${Math.max(1, Math.floor(window.deadline - window.assertCurrent()))}ms`
          await tx.execute(
            sql`select set_config('statement_timeout',${ms},true),set_config('lock_timeout',${ms},true),set_config('idle_in_transaction_session_timeout',${ms},true)`,
          )
          window.assertCurrent()
        }
        await beforeSql()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`messaging:weekly-parent-report:${key}`},0))`,
        )
        // Um vencedor já aceito é fato anterior; não se torna novo efeito por expiração do perdedor.
        const [previous] = await tx
          .select({ id: messages.id, parentReportAcceptance: messages.parentReportAcceptance })
          .from(messages)
          .where(and(eq(messages.consumerId, 'members'), eq(messages.idempotencyKey, key)))
          .limit(1)
        if (previous) {
          const receipt = this.qualifiedReceipt(previous, key)
          if (
            receipt.fingerprint !== hashes.fingerprint ||
            receipt.scopeFingerprint !== hashes.scopeFingerprint
          )
            throw new IdempotencyConflictError(
              'A intenção já existe com conteúdo ou destinação diferente.',
            )
          return receipt
        }
        await beforeSql()
        const base = {
          schemaVersion: 1,
          purpose: 'weekly_parent_report_v2',
          intent: { guardian: command.guardian, weekKey: command.weekKey },
          intentKey: key,
          ...hashes,
          authorizationSnapshotHash: qualification.authorizationSnapshotHash,
          originalWindow: request.window,
          authorityValidUntil: qualification.authorityValidUntil,
          admissionExpiresAt: parentReportWeekBounds(command.weekKey).to,
        }
        const [inserted] = await tx
          .insert(messages)
          .values({
            ...toRow(message),
            parentReportAcceptance: sql`${JSON.stringify(base)}::jsonb || jsonb_build_object('acceptedAt',to_char(clock_timestamp() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))`,
          })
          .returning({ id: messages.id, parentReportAcceptance: messages.parentReportAcceptance })
        if (!inserted) throw new ParentReportAcceptanceUnavailableError()
        window.assertCurrent()
        const receipt = this.qualifiedReceipt(inserted, key)
        await beforeSql()
        const hadEvents = await this.writeEvents(tx, message)
        window.assertCurrent()
        await beforeSql()
        await tx.execute(sql`select pg_notify(${PG_CHANNELS.sends}, '')`)
        if (hadEvents) await tx.execute(sql`select pg_notify(${PG_CHANNELS.outbox}, '')`)
        window.assertCurrent()
        // A constraint diferida valida o relógio DB novamente ao fechar o COMMIT.
        return receipt
      })
    } catch (error) {
      if (error instanceof IdempotencyConflictError) throw error
      throw new ParentReportAcceptanceUnavailableError()
    }
  }

  async create(message: Message): Promise<void> {
    try {
      await this.db.transaction(async (tx) => {
        await tx.insert(messages).values(toRow(message))
        const hadEvents = await this.writeEvents(tx, message)
        // Acorda o worker de envio na hora (poll é a rede de segurança).
        await tx.execute(sql`select pg_notify(${PG_CHANNELS.sends}, '')`)
        if (hadEvents) await tx.execute(sql`select pg_notify(${PG_CHANNELS.outbox}, '')`)
      })
    } catch (error) {
      // Corrida check-then-insert da idempotência: requisição concorrente com a
      // mesma (consumerId, idempotencyKey) venceu — o chamador devolve a existente.
      if (isUniqueViolation(error) && message.state.consumerId && message.state.idempotencyKey) {
        throw new IdempotencyConflictError(
          `Mensagem já enfileirada para (${message.state.consumerId}, ${message.state.idempotencyKey})`,
        )
      }
      throw error
    }
  }

  async update(message: Message): Promise<void> {
    return this.writeVersioned(message)
  }

  async withdrawQueued(message: Message): Promise<void> {
    const owner = message.state.consumerId
    if (!owner || message.status !== 'SUPPRESSED')
      throw new ValidationError('Retirada de mensagem inválida')
    return this.writeVersioned(
      message,
      and(inArray(messages.status, ['QUEUED', 'SCHEDULED']), eq(messages.consumerId, owner)),
    )
  }

  private async writeVersioned(message: Message, precondition?: SQL): Promise<void> {
    const s = message.state
    await this.db.transaction(async (tx) => {
      const updated = await tx
        .update(messages)
        // SÓ os campos mutáveis pós-criação: regravar a linha inteira (incl. o
        // rendered_body de ~6KB) a cada transição de status multiplicava WAL/bloat.
        .set({
          status: s.status,
          providerMessageId: s.providerMessageId,
          failureReason: s.failureReason,
          failureCode: s.failureCode,
          nextAttemptAt: s.nextAttemptAt,
          attempts: s.attempts,
          laneId: s.laneId,
          sentAt: s.sentAt,
          deliveredAt: s.deliveredAt,
          readAt: s.readAt,
          terminalAt: s.terminalAt,
          version: message.version + 1,
        })
        .where(
          and(eq(messages.id, message.id), eq(messages.version, message.version), precondition),
        )
        .returning({ id: messages.id })
      if (updated.length === 0) throw new ConcurrencyConflictError(message.id)
      const hadEvents = await this.writeEvents(tx, message)
      if (hadEvents) await tx.execute(sql`select pg_notify(${PG_CHANNELS.outbox}, '')`)
      // Pode ter voltado a QUEUED (retry) → reavalia no worker.
      await tx.execute(sql`select pg_notify(${PG_CHANNELS.sends}, '')`)
    })
  }

  private async writeEvents(
    tx: Parameters<Parameters<Database['transaction']>[0]>[0],
    message: Message,
  ): Promise<boolean> {
    const events = message.pullEvents()
    if (events.length === 0) return false
    await tx.insert(outbox).values(
      events.map((e) => ({
        aggregateId: e.aggregateId,
        eventName: e.eventName,
        payload: e.toPayload(),
      })),
    )
    return true
  }

  async findById(id: string): Promise<Message | null> {
    const [row] = await this.db.select().from(messages).where(eq(messages.id, id)).limit(1)
    return row ? toAggregate(row) : null
  }

  async findByProviderMessageId(providerMessageId: string): Promise<Message | null> {
    const [row] = await this.db
      .select()
      .from(messages)
      .where(eq(messages.providerMessageId, providerMessageId))
      .limit(1)
    return row ? toAggregate(row) : null
  }

  async findByIdempotency(consumerId: string, idempotencyKey: string): Promise<Message | null> {
    const [row] = await this.db
      .select()
      .from(messages)
      .where(and(eq(messages.consumerId, consumerId), eq(messages.idempotencyKey, idempotencyKey)))
      .limit(1)
    return row ? toAggregate(row) : null
  }

  async listForAdmin(query: ListMessagesQuery): Promise<{ items: Message[]; total: number }> {
    const conditions = [
      query.channel ? eq(messages.channel, query.channel) : undefined,
      query.status ? eq(messages.status, query.status) : undefined,
    ].filter(Boolean)
    const where = conditions.length > 0 ? and(...conditions) : undefined

    const rows = await this.db
      .select()
      .from(messages)
      .where(where)
      .orderBy(desc(messages.createdAt))
      .limit(query.limit)
      .offset(query.offset)
    const totalRows = await this.db.select({ value: count() }).from(messages).where(where)
    return { items: rows.map(toAggregate), total: totalRows[0]?.value ?? 0 }
  }

  async claimDueEmail(limit: number, now: Date, leaseMs: number): Promise<Message[]> {
    return this.db.transaction(async (tx) => {
      const due = await tx
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.channel, 'email'),
            // SENDING entra como REAPER: claim antigo cujo lease (nextAttemptAt)
            // venceu — crash/erro entre o claim e o update não prende a mensagem.
            inArray(messages.status, ['QUEUED', 'SCHEDULED', 'SENDING']),
            lte(messages.scheduledAt, now),
            lte(messages.nextAttemptAt, now),
          ),
        )
        .orderBy(desc(messages.priority), asc(messages.scheduledAt))
        .limit(limit)
        .for('update', { skipLocked: true })
      if (due.length === 0) return []
      return this.markClaimed(tx, due, now, leaseMs)
    })
  }

  private dueWhatsApp(now: Date) {
    return and(
      eq(messages.channel, 'whatsapp'),
      // Filtrar antes do claim preserva status, tentativas e prioridade dos outros destinos.
      this.whatsappTestRecipient === undefined
        ? undefined
        : eq(messages.recipientPhone, this.whatsappTestRecipient),
      inArray(messages.status, ['QUEUED', 'SCHEDULED', 'SENDING']),
      lte(messages.scheduledAt, now),
      lte(messages.nextAttemptAt, now),
    )
  }

  async hasDueWhatsApp(now: Date): Promise<boolean> {
    const rows = await this.db
      .select({ id: messages.id })
      .from(messages)
      .where(this.dueWhatsApp(now))
      .limit(1)
    return rows.length > 0
  }

  async claimNextWhatsApp(now: Date, leaseMs: number): Promise<Message | null> {
    return this.db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(messages)
        .where(this.dueWhatsApp(now))
        .orderBy(desc(messages.priority), asc(messages.scheduledAt))
        .limit(1)
        .for('update', { skipLocked: true })
      if (!row) return null
      const [claimed] = await this.markClaimed(tx, [row], now, leaseMs)
      return claimed ?? null
    })
  }

  async cleanup(olderThan: Date): Promise<number> {
    const result = await this.db.delete(messages).where(
      and(
        // NUNCA toca pendentes nem SENT — webhooks de entrega/leitura podem chegar tarde.
        inArray(messages.status, ['DELIVERED', 'READ', 'FAILED', 'SUPPRESSED']),
        lt(messages.createdAt, olderThan),
        // O dedupe do relatório fica disponível até fechar a admissão, mesmo com retenção1dia.
        sql`case when ${messages.parentReportAcceptance} is not null
          then messaging.weekly_parent_report_admission_closed(${messages.parentReportAcceptance})
          when ${messages.templateKey}='weekly-report'
          then ${messages.createdAt} < (date_trunc('week',clock_timestamp() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')
          else true end`,
      ),
    )
    return Number((result as unknown as { count?: number }).count ?? 0)
  }

  /**
   * Marca as linhas selecionadas como SENDING com lease (`nextAttemptAt = now +
   * leaseMs`). Linhas que JÁ estavam SENDING (re-claim de lease vencido) ganham
   * `attempts + 1` — limita re-envios de um claim zumbi (o worker falha a mensagem
   * quando `attempts >= maxAttempts`).
   */
  private async markClaimed(
    tx: Parameters<Parameters<Database['transaction']>[0]>[0],
    rows: MessageRow[],
    now: Date,
    leaseMs: number,
  ): Promise<Message[]> {
    const leaseUntil = new Date(now.getTime() + leaseMs)
    const freshIds = rows.filter((r) => r.status !== 'SENDING').map((r) => r.id)
    const staleIds = rows.filter((r) => r.status === 'SENDING').map((r) => r.id)
    if (freshIds.length > 0) {
      await tx
        .update(messages)
        .set({ status: 'SENDING', nextAttemptAt: leaseUntil })
        .where(inArray(messages.id, freshIds))
    }
    if (staleIds.length > 0) {
      await tx
        .update(messages)
        .set({
          status: 'SENDING',
          nextAttemptAt: leaseUntil,
          attempts: sql`${messages.attempts} + 1`,
        })
        .where(inArray(messages.id, staleIds))
    }
    return rows.map((r) =>
      toAggregate({
        ...r,
        status: 'SENDING',
        nextAttemptAt: leaseUntil,
        attempts: r.status === 'SENDING' ? r.attempts + 1 : r.attempts,
      }),
    )
  }
}
