import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { AcceptParentReportService } from '../../src/application/parent-report/accept-parent-report.service'
import { SendMessageService } from '../../src/application/send-message/send-message.service'
import { CreateSenderService } from '../../src/application/senders/sender-admin.service'
import { Template } from '../../src/domain/template/template.aggregate'
import { createParentReportAcceptanceAuthorityGateway } from '../../src/infrastructure/gateways/parent-report-authority.gateway'
import { DrizzleMessageRepository } from '../../src/infrastructure/persistence/drizzle/message.repository'
import { DrizzleSenderRepository } from '../../src/infrastructure/persistence/drizzle/sender.repository'
import { DrizzleSuppressionRepository } from '../../src/infrastructure/persistence/drizzle/suppression.repository'
import { DrizzleTemplateRepository } from '../../src/infrastructure/persistence/drizzle/template.repository'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { parentReportRoutes } from '../../src/interfaces/http/routes/parent-report.routes'
import { openParentReportDatabase } from './owned-parent-report-database'

/** Actual SQL/migrations/renderer/acceptance/HTTP. Deliberately no worker or real provider. */
export async function createNativeParentReportProbe(options: {
  databaseUrl: string
  gatewayUrl: string
  hmacSecret: string
  internalToken: string
}) {
  const connection = await openParentReportDatabase(options.databaseUrl)
  try {
    const clock = { now: () => new Date() },
      templates = new DrizzleTemplateRepository(connection.db),
      senders = new DrizzleSenderRepository(connection.db),
      messages = new DrizzleMessageRepository(connection.db),
      logger = createLogger({ level: 'error' })
    await templates.create(
      Template.create({
        id: crypto.randomUUID(),
        key: 'weekly-report',
        channel: 'email',
        name: 'Resumo sintético',
        subject: 'Resumo sintético',
        body: '{{resumo}}',
        variables: ['resumo'],
        now: clock.now(),
      }),
    )
    await new CreateSenderService(senders, clock, () => crypto.randomUUID()).execute({
      fromEmail: 'team@example.invalid',
      fromName: 'Equipe sintética',
      isDefault: true,
    })
    const preparation = new SendMessageService(
        templates,
        messages,
        senders,
        new DrizzleSuppressionRepository(connection.db),
        clock,
        () => crypto.randomUUID(),
        5,
      ),
      service = new AcceptParentReportService({
        repository: messages,
        preparation,
        clock,
        authority: createParentReportAcceptanceAuthorityGateway({
          gatewayUrl: options.gatewayUrl,
          hmacSecret: options.hmacSecret,
          clock,
        }),
      }),
      app = new Elysia()
        .onError(({ code, error, set }) => {
          const result = buildErrorResponse({ code, error, logger })
          set.status = result.status
          return result.body
        })
        .use(parentReportRoutes({ service, internalToken: options.internalToken }))
        .get('/health', () => ({ status: 'ok' }))
    return {
      handle: (request: Request): Promise<Response> => app.handle(request),
      async inventory() {
        return connection.sql<
          {
            id: string
            recipient_email: string
            status: string
            events: number
            qualified: boolean
          }[]
        >`
          select m.id,m.recipient_email,m.status,m.parent_report_acceptance is not null as qualified,
            (select count(*)::int from messaging.outbox o where o.aggregate_id=m.id::text) as events
          from messaging.messages m order by m.created_at,m.id`
      },
      async messageContent() {
        return connection.sql<
          { variables: { resumo: string } }[]
        >`select variables from messaging.messages order by created_at,id`
      },
      close: connection.close,
    }
  } catch (error) {
    await connection.close()
    throw error
  }
}
