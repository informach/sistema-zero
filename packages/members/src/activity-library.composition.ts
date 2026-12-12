import type { AccessDecision, LearnerAccessDecisionRequest } from '@sistemazero/core/access-rights'
import { ActivityAuthoringService } from './application/activity-library/activity-authoring.service'
import { ActivityLearnerService } from './application/activity-library/activity-learner.service'
import {
  ActivityLibraryAdminService,
  ActivityLibraryDirectoryService,
} from './application/activity-library/activity-library-admin.service'
import { ActivityManifestService } from './application/activity-library/activity-manifests.service'
import { ActivityTrackImportService } from './application/activity-library/activity-track-import.service'
import type { ActivityPublicationEnvironment } from './domain/activity-library/publication-environment'
import { DrizzleActivityLibraryRepository } from './infrastructure/persistence/drizzle/activity-library.repository'
import { DrizzleActivityManifestRepository } from './infrastructure/persistence/drizzle/activity-manifests.repository'
import { DrizzleActivityTrackImportRepository } from './infrastructure/persistence/drizzle/activity-track-import.repository'
import type { Database } from './infrastructure/persistence/drizzle/db'
import type {
  activityLibraryAdminRoutes,
  activityLibraryInternalRoutes,
} from './interfaces/http/routes/activity-library.routes'
import type { activityManifestRoutes } from './interfaces/http/routes/activity-manifests.routes'
import type { activityTrackImportRoutes } from './interfaces/http/routes/activity-track-import.routes'

/**
 * Bibliotecas de atividades (P1-10). Usa só variáveis existentes. A leitura infantil fica
 * composta (sem rota pública) até o player da P1-11; a confirmação de material depende do
 * consumer HMAC `admin-bff` no Gateway, e a consulta da venda, do consumer `funnel`.
 */
export function createActivityLibrary(input: {
  db: Database
  env: Readonly<{ INTERNAL_API_TOKEN?: string }>
  clock: () => Date
  publicationEnvironment?: ActivityPublicationEnvironment
  access: { decide(input: LearnerAccessDecisionRequest): Promise<AccessDecision> }
  /** Trava da Publicação (melhoria do admin, Lote 8); ausente = nada muda. */
}): {
  learner: ActivityLearnerService
  httpDeps: {
    activityLibraryAdmin: Parameters<typeof activityLibraryAdminRoutes>[0]
    activityLibraryInternal: Parameters<typeof activityLibraryInternalRoutes>[0]
    activityManifests: Parameters<typeof activityManifestRoutes>[0]
    activityTrackImport: Parameters<typeof activityTrackImportRoutes>[0]
  }
} {
  const repository = new DrizzleActivityLibraryRepository(
    input.db,
    input.clock,
    input.publicationEnvironment,
  )
  const authoring = new ActivityAuthoringService(repository)
  const internalToken = input.env.INTERNAL_API_TOKEN
  return {
    learner: new ActivityLearnerService({ access: input.access, repository }),
    httpDeps: {
      activityTrackImport: {
        tracks: new ActivityTrackImportService(
          new DrizzleActivityTrackImportRepository(input.db, input.clock),
        ),
        internalToken,
      },
      activityManifests: {
        manifests: new ActivityManifestService(
          new DrizzleActivityManifestRepository(input.db, input.clock),
        ),
        internalToken,
      },
      activityLibraryAdmin: {
        libraries: new ActivityLibraryAdminService(repository),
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
