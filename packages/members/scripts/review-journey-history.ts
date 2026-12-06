import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { JourneyHistoryReviewService } from '../src/application/gamification/journey-history-review.service'
import { createHistoryIdentitySourceHttpGateway } from '../src/infrastructure/gateways/history-identity-source-http.gateway'
import { createLearningEventDeliveryLifecycleHttpGateway } from '../src/infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import { createDbConnection } from '../src/infrastructure/persistence/drizzle/db'
import { DrizzleJourneyHistoryReviewRepository } from '../src/infrastructure/persistence/drizzle/journey-history-review.repository'

const Request = z.discriminatedUnion('action', [
  z.strictObject({
    action: z.literal('preview'),
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }),
    selection: z.unknown(),
  }),
  z.strictObject({
    action: z.literal('apply'),
    confirmation: z.literal('PRESERVAR_HISTORICO'),
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }),
    command: z.unknown(),
  }),
])

/** Operador privado. Fonte/Auth/sessão reais, nenhum segredo em argumento ou saída. Sem modo automático. */
export async function runJourneyHistoryReview(input: unknown) {
  const request = Request.parse(input)
  const { DATABASE_URL, AUTH_BASE_URL, AUTH_INTERNAL_TOKEN } = process.env
  if (!DATABASE_URL || !AUTH_BASE_URL || !AUTH_INTERNAL_TOKEN)
    throw new Error('Fontes privadas da revisão não configuradas.')
  const connection = createDbConnection(DATABASE_URL, { max: 1, statementTimeoutMs: 2000 })
  const clock = () => new Date()
  const service = new JourneyHistoryReviewService({
    identities: createHistoryIdentitySourceHttpGateway({
      baseUrl: AUTH_BASE_URL,
      internalToken: AUTH_INTERNAL_TOKEN,
      clock,
    }),
    lifecycle: createLearningEventDeliveryLifecycleHttpGateway({
      baseUrl: AUTH_BASE_URL,
      internalToken: AUTH_INTERNAL_TOKEN,
      clock,
    }),
    repository: new DrizzleJourneyHistoryReviewRepository(connection.db, clock),
    clock,
  })
  try {
    return request.action === 'preview'
      ? await service.preview(request.actor, request.selection)
      : await service.apply(request.actor, request.command)
  } finally {
    await connection.close()
  }
}

if (import.meta.main) {
  try {
    console.log(JSON.stringify(await runJourneyHistoryReview(JSON.parse(await Bun.stdin.text()))))
  } catch {
    console.error('Revisão não aplicada. Confira as fontes e a captura antes de repetir.')
    process.exitCode = 1
  }
}
