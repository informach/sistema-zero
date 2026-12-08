import { CreationCutAdminService } from './application/creations/creation-cut-admin.service'
import { resolveCreationCutEnvironment } from './application/creations/creation-cut-environment'
import { CreationSourceCutService } from './application/creations/creation-source-cut.service'
import { CreationSubjectAnchoringService } from './application/creations/creation-subject-anchoring.service'
import { createHistoryIdentitySourceHttpGateway } from './infrastructure/gateways/history-identity-source-http.gateway'
import { createLearningEventDeliveryLifecycleHttpGateway } from './infrastructure/gateways/learning-event-delivery-lifecycle-http.gateway'
import {
  readCreationCutInventory,
  readCreationPrecopyCounts,
} from './infrastructure/persistence/drizzle/creation-cut-inventory'
import { DrizzleCreationHistoryClassificationRepository } from './infrastructure/persistence/drizzle/creation-history-classification.repository'
import { DrizzleCreationHistoryImportRepository } from './infrastructure/persistence/drizzle/creation-history-import.repository'
import { DrizzleCreationSourceRepository } from './infrastructure/persistence/drizzle/creation-source.repository'
import { DrizzleCreationSourceActivationRepository } from './infrastructure/persistence/drizzle/creation-source-activation.repository'
import { DrizzleCreationSourceCutRepository } from './infrastructure/persistence/drizzle/creation-source-cut.repository'
import { DrizzleCreationSubjectAnchoringStore } from './infrastructure/persistence/drizzle/creation-subject-anchoring'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleJourneyHistoryReviewRepository } from './infrastructure/persistence/drizzle/journey-history-review.repository'
import type { creationSourceCutAdminRoutes } from './interfaces/http/routes/creation-source-cut-admin.routes'

/**
 * Virada das criações, lote V7b-admin: as rotas da página "Virada das criações". Só com o Auth
 * configurado (a sessão viva da administradora) e o token interno (a chave do selo da prévia). O
 * ambiente sai da régua única do CLI e da página (`resolveCreationCutEnvironment`): staging só com
 * o Railway em staging; local só sem Railway, com o banco e o Auth em loopback e fora de produção;
 * o resto (produção) recusa até um lote próprio.
 */
export function createCreationCutAdmin(input: {
  db: Database
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    INTERNAL_API_TOKEN?: string
    REQUIRE_ADMIN: boolean
    DATABASE_URL?: string
    NODE_ENV?: string
  }>
  clock: () => Date
  railwayEnvironment: string | undefined
}): { httpDeps: { creationCutAdmin?: Parameters<typeof creationSourceCutAdminRoutes>[0] } } {
  const { db, env, clock } = input
  if (!env.AUTH_BASE_URL || !env.AUTH_INTERNAL_TOKEN || !env.INTERNAL_API_TOKEN)
    return { httpDeps: {} }
  const auth = { baseUrl: env.AUTH_BASE_URL, internalToken: env.AUTH_INTERNAL_TOKEN, clock }
  const identities = createHistoryIdentitySourceHttpGateway(auth)
  const imports = new DrizzleCreationHistoryImportRepository(db, clock)
  const cut = new CreationSourceCutService({
    source: identities,
    controls: new DrizzleCreationSourceRepository(db, clock),
    cuts: new DrizzleCreationSourceCutRepository(db, clock),
    classifier: new DrizzleCreationHistoryClassificationRepository(db, clock),
    imports,
    activation: new DrizzleCreationSourceActivationRepository(db, clock),
    clock,
  })
  const anchoring = new CreationSubjectAnchoringService({
    identities,
    lifecycle: createLearningEventDeliveryLifecycleHttpGateway(auth),
    reviews: new DrizzleJourneyHistoryReviewRepository(db, clock),
    store: new DrizzleCreationSubjectAnchoringStore(db),
    clock,
  })
  const environment = resolveCreationCutEnvironment({
    RAILWAY_ENVIRONMENT_NAME: input.railwayEnvironment,
    NODE_ENV: env.NODE_ENV,
    DATABASE_URL: env.DATABASE_URL,
    AUTH_BASE_URL: env.AUTH_BASE_URL,
  })
  return {
    httpDeps: {
      creationCutAdmin: {
        service: new CreationCutAdminService({
          environment,
          secret: env.INTERNAL_API_TOKEN,
          cut,
          imports,
          anchoring,
          inventory: async () => (await readCreationCutInventory(db)).inventory,
          precopies: () => readCreationPrecopyCounts(db),
          clock,
        }),
        internalToken: env.INTERNAL_API_TOKEN,
        requireAdminEnabled: env.REQUIRE_ADMIN,
      },
    },
  }
}
