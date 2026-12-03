import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { AutomationService } from '../../src/application/ai/automation.service'
import { KnowledgeAnswerService } from '../../src/application/ai/knowledge-answer.service'
import { TicketAiService } from '../../src/application/ai/ticket-ai.service'
import { ConnectionService } from '../../src/application/connection/connection.service'
import { GmailAccountService } from '../../src/application/connection/gmail-account.service'
import { OAuthService } from '../../src/application/connection/oauth.service'
import { KbService } from '../../src/application/kb/kb.service'
import { SettingsService } from '../../src/application/settings/settings.service'
import { CustomerTicketService } from '../../src/application/tickets/customer-ticket.service'
import { ProtectedHubReportService } from '../../src/application/tickets/protected-hub-report.service'
import { ReplyService } from '../../src/application/tickets/reply.service'
import { TicketService } from '../../src/application/tickets/ticket.service'
import type { ProtectedHubTargetSourcePort } from '../../src/domain/ports/protected-hub-report.port'
import { loadEnv } from '../../src/infrastructure/config/env'
import { DrizzleAiRunRepository } from '../../src/infrastructure/persistence/drizzle/ai-run.repository'
import { DrizzleAutomationRepository } from '../../src/infrastructure/persistence/drizzle/automation.repository'
import { DrizzleConnectionRepository } from '../../src/infrastructure/persistence/drizzle/connection.repository'
import { DrizzleCustomerTicketRepository } from '../../src/infrastructure/persistence/drizzle/customer-ticket.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleKbRepository } from '../../src/infrastructure/persistence/drizzle/kb.repository'
import { DrizzleMessageRepository } from '../../src/infrastructure/persistence/drizzle/message.repository'
import { DrizzleOAuthStateRepository } from '../../src/infrastructure/persistence/drizzle/oauth-state.repository'
import { DrizzlePortalNotificationOutboxRepository } from '../../src/infrastructure/persistence/drizzle/portal-notification-outbox.repository'
import { DrizzleProtectedHubReportRepository } from '../../src/infrastructure/persistence/drizzle/protected-hub-report.repository'
import { DrizzleReplyDeliveryRepository } from '../../src/infrastructure/persistence/drizzle/reply-delivery.repository'
import { protectedHubReports } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSettingsRepository } from '../../src/infrastructure/persistence/drizzle/settings.repository'
import { DrizzleTicketRepository } from '../../src/infrastructure/persistence/drizzle/ticket.repository'
import { PortalNotificationWorker } from '../../src/infrastructure/workers/portal-notification-worker'
import { createServer } from '../../src/interfaces/http/server'
import { FakeLlmClient } from '../fakes/ai'
import { FakeGmailClient } from '../fakes/gmail'
import { FakeMessagingGateway } from '../fakes/messaging'

export const helpdeskTestDatabaseUrl = process.env.HELPDESK_TEST_DATABASE_URL
if (helpdeskTestDatabaseUrl && !/helpdesk_test/i.test(helpdeskTestDatabaseUrl))
  throw new Error('HELPDESK_TEST_DATABASE_URL deve apontar para um banco descartável helpdesk_test')
if (process.env.HELPDESK_TEST_REQUIRED === '1' && !helpdeskTestDatabaseUrl)
  throw new Error('HELPDESK_TEST_DATABASE_URL obrigatória nesta bateria.')

const INTERNAL_TOKEN = 'helpdesk-p114-internal-token'
const silent = { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} }

/**
 * Atendimento inteiro sobre PostgreSQL real (banco novo por bateria, migrations oficiais): as
 * mesmas classes do `composition-root`. Dublês só nos externos: Gmail, modelo de IA e o envio
 * do messaging (o aviso fica na outbox real e o worker real o entrega ao dublê).
 */
export async function openProtectedChannelsApp(
  options: {
    databaseUrl?: string
    clock?: () => Date
    protectedHubTargets?: (clock: () => Date) => ProtectedHubTargetSourcePort
  } = {},
) {
  const configured = options.databaseUrl ?? helpdeskTestDatabaseUrl
  if (!configured) throw new Error('URL ausente.')
  const base = new URL(configured)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) ||
    !/^\/helpdesk_test/.test(base.pathname)
  )
    throw new Error('Banco Helpdesk descartável local obrigatório.')
  const databaseName = `helpdesk_test_p114_${randomUUID().replaceAll('-', '')}`
  const adminUrl = new URL(base)
  adminUrl.pathname = '/postgres'
  const admin = postgres(adminUrl.toString(), { max: 1, onnotice: () => {} })
  await admin.unsafe(`create database "${databaseName}"`)
  const url = new URL(base)
  url.pathname = `/${databaseName}`
  const connection: DbConnection = createDbConnection(url.toString(), { max: 6 })
  const migrator = postgres(url.toString(), { max: 1, onnotice: () => {} })
  const { drizzle } = await import('drizzle-orm/postgres-js')
  await migrate(drizzle(migrator), {
    migrationsFolder: path.join(
      import.meta.dir,
      '../../src/infrastructure/persistence/drizzle/migrations',
    ),
    migrationsTable: 'helpdesk_migrations',
    migrationsSchema: 'drizzle',
  })
  await migrator.end({ timeout: 2 })

  let clock = new Date('2027-03-01T12:00:00.000Z')
  const now = () => options.clock?.() ?? clock
  const idGen = () => randomUUID()
  const db = connection.db
  const tickets = new DrizzleTicketRepository(connection)
  const messages = new DrizzleMessageRepository(db)
  const customerTickets = new DrizzleCustomerTicketRepository(db)
  const outbox = new DrizzlePortalNotificationOutboxRepository(db)
  const deliveries = new DrizzleReplyDeliveryRepository(db)
  const settings = new DrizzleSettingsRepository(db)
  const connections = new DrizzleConnectionRepository(connection)
  const aiRuns = new DrizzleAiRunRepository(db)
  const kb = new DrizzleKbRepository(db)
  const llm = new FakeLlmClient()
  const gmail = new FakeGmailClient()
  const messaging = new FakeMessagingGateway()
  const env = loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: url.toString(),
    INTERNAL_API_TOKEN: INTERNAL_TOKEN,
  })
  // IA ligada de propósito: prova que o caso protegido fica fora mesmo com ela configurada.
  const ticketService = new TicketService(tickets, messages, { aiEnabled: true }, now, idGen)
  const customerTicketService = new CustomerTicketService(
    customerTickets,
    messages,
    { aiEnabled: true },
    now,
    idGen,
  )
  const answers = new KnowledgeAnswerService(llm, kb, aiRuns, 12_000, now, idGen)
  const automation = new AutomationService(
    new DrizzleAutomationRepository(db, 'fake-model'),
    'fake-model',
    now,
  )
  const gmailAccount = new GmailAccountService(connections, null, now, silent)
  const reply = new ReplyService(
    tickets,
    messages,
    deliveries,
    connections,
    settings,
    gmailAccount,
    gmail,
    { fromName: 'Sistema Zero' },
    { adult: 'https://community.test', kids: 'https://kids.test' },
    now,
    idGen,
    silent,
    aiRuns,
  )
  const ai = new TicketAiService(llm, tickets, messages, answers, { maxThreadChars: 24_000 }, now)
  const worker = new PortalNotificationWorker({
    outbox,
    messaging,
    now,
    logger: silent,
    config: { intervalMs: 1_000, leaseMs: 30_000, retryBaseMs: 1_000, retryMaxMs: 60_000 },
  })
  const app = createServer({
    protectedHubReports: options.protectedHubTargets
      ? {
          internalToken: INTERNAL_TOKEN,
          service: new ProtectedHubReportService(
            new DrizzleProtectedHubReportRepository(db),
            options.protectedHubTargets(now),
            now,
            idGen,
          ),
        }
      : undefined,
    env,
    logger: silent,
    readiness: async () => ({ ready: true, checks: { db: 'ok' } }),
    tickets: {
      tickets: ticketService,
      reply,
      ai,
      automation,
      answers,
      internalToken: INTERNAL_TOKEN,
      requireStaffEnabled: true,
    },
    customerTickets: { tickets: customerTicketService, internalToken: INTERNAL_TOKEN },
    kb: {
      kb: new KbService(kb, now, idGen),
      answers,
      internalToken: INTERNAL_TOKEN,
      requireStaffEnabled: true,
    },
    settings: {
      settings: new SettingsService(settings, now),
      automation,
      internalToken: INTERNAL_TOKEN,
      requireStaffEnabled: true,
    },
    connection: {
      connection: new ConnectionService(connections, null, now, silent),
      internalToken: INTERNAL_TOKEN,
      requireStaffEnabled: true,
    },
    oauth: {
      oauth: new OAuthService(
        new DrizzleOAuthStateRepository(db),
        connections,
        null,
        null,
        gmail,
        { stateTtlMinutes: 10 },
        now,
        idGen,
        silent,
      ),
      internalToken: INTERNAL_TOKEN,
      requireStaffEnabled: true,
    },
  })

  const call = async (
    method: string,
    pathname: string,
    headers: Record<string, string>,
    body?: unknown,
  ) => {
    const response = await app.handle(
      new Request(`http://helpdesk.test${pathname}`, {
        method,
        headers: {
          'content-type': 'application/json',
          'x-internal-token': INTERNAL_TOKEN,
          ...headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
    )
    const text = await response.text()
    return { status: response.status, body: text ? (JSON.parse(text) as unknown) : null }
  }

  return {
    connection,
    db,
    llm,
    messaging,
    worker,
    tickets,
    call,
    advance(ms: number) {
      clock = new Date(clock.getTime() + ms)
    },
    async close() {
      await connection.close()
      try {
        await admin.unsafe(`drop database "${databaseName}" with (force)`)
      } finally {
        await admin.end({ timeout: 2 })
      }
    },
  }
}

/** Conta adulta no portal (sem perfil infantil, sem sessão da criança). */
export function adultHeaders(account: { id: string; email: string; name?: string }) {
  return {
    'x-auth-user-id': account.id,
    'x-auth-user-email': account.email,
    'x-auth-user-name': account.name ?? 'Responsável',
    'x-auth-user-status': 'active',
  }
}

/** Sessão de estudo da criança (o gateway injeta a conta responsável e o contexto student). */
export function learnerHeaders(learner: { profileId: string; accountId: string }) {
  return {
    'x-auth-user-id': learner.profileId,
    'x-auth-account-id': learner.accountId,
    'x-auth-kids-context': 'student',
    'x-auth-user-status': 'active',
  }
}

export function staffHeaders(member: { id: string; role: 'staff' | 'admin' | 'superadmin' }) {
  return {
    'x-auth-user-id': member.id,
    'x-auth-user-name': 'Equipe',
    'x-auth-user-role': member.role,
    'x-auth-user-status': 'active',
  }
}

/** A consulta permanece no dono do schema/ORM; probes entre serviços recebem apenas dados. */
export async function protectedHubReportRows(
  app: Pick<Awaited<ReturnType<typeof openProtectedChannelsApp>>, 'db'>,
  operationId: string,
) {
  return app.db
    .select()
    .from(protectedHubReports)
    .where(eq(protectedHubReports.operationId, operationId))
}
