import type { AccessDecision, LearnerAccessDecisionRequest } from '@sistemazero/core/access-rights'
import { ActivityAuthoringService } from './application/activity-library/activity-authoring.service'
import { ActivityLearnerService } from './application/activity-library/activity-learner.service'
import {
  ActivityLibraryAdminService,
  ActivityLibraryDirectoryService,
} from './application/activity-library/activity-library-admin.service'
import type { EditorialPublicationGate } from './domain/ports/editorial-repository.port'
import { DrizzleActivityLibraryRepository } from './infrastructure/persistence/drizzle/activity-library.repository'
import type { Database } from './infrastructure/persistence/drizzle/db'
import type {
  activityLibraryAdminRoutes,
  activityLibraryInternalRoutes,
} from './interfaces/http/routes/activity-library.routes'

/**
 * Bibliotecas de atividades (P1-10). Usa só variáveis existentes. A leitura infantil fica
 * composta (sem rota pública) até o player da P1-11; a confirmação de material depende do
 * consumer HMAC `admin-bff` no Gateway, e a consulta da venda, do consumer `funnel`.
 */
export function createActivityLibrary(input: {
  db: Database
  env: Readonly<{ INTERNAL_API_TOKEN?: string }>
  clock: () => Date
  access: { decide(input: LearnerAccessDecisionRequest): Promise<AccessDecision> }
  /** Trava da Publicação (melhoria do admin, Lote 8); ausente = nada muda. */
  editorial?: EditorialPublicationGate
}): {
  learner: ActivityLearnerService
  httpDeps: {
    activityLibraryAdmin: Parameters<typeof activityLibraryAdminRoutes>[0]
    activityLibraryInternal: Parameters<typeof activityLibraryInternalRoutes>[0]
  }
} {
  const repository = new DrizzleActivityLibraryRepository(input.db, input.clock)
  const authoring = new ActivityAuthoringService(repository, input.editorial)
  const internalToken = input.env.INTERNAL_API_TOKEN
  return {
    learner: new ActivityLearnerService({ access: input.access, repository }),
    httpDeps: {
      activityLibraryAdmin: {
        libraries: new ActivityLibraryAdminService(repository, input.editorial),
        authoring,
        internalToken,
      },
      activityLibraryInternal: {
        authoring,
        directory: new ActivityLibraryDirectoryService(repository),
        internalToken,
      },
    },
  }
}
