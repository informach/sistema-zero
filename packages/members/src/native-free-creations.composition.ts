import type { AccessShadowService } from './application/access-rights/access-shadow.service'
import { FreeToolAccessService } from './application/creations/free-tool-access.service'
import { NativeFreeCreationsService } from './application/creations/native-free-creations.service'
import { createCurrentLearningActorHttpGateway } from './infrastructure/gateways/current-learning-actor-http.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleFreeToolAccessReader } from './infrastructure/persistence/drizzle/free-tool-access.reader'
import { DrizzleCanonicalLearningCreationsRepository } from './infrastructure/persistence/drizzle/learning-creations.repository'

/** Prepared composition; the source cutover and route mounting remain explicit. */
export function createNativeFreeCreations(input: {
  db: Database
  clock: () => Date
  shadow: Pick<AccessShadowService, 'observeTools'>
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    INTERNAL_API_TOKEN?: string
  }>
}) {
  const { db, clock, env, shadow } = input,
    reader = new DrizzleFreeToolAccessReader(db, clock),
    access = new FreeToolAccessService({
      actors: createCurrentLearningActorHttpGateway({
        baseUrl: env.AUTH_BASE_URL,
        internalToken: env.AUTH_INTERNAL_TOKEN,
        clock,
      }),
      reader,
      subjects: reader,
      shadow,
      clock,
    })
  return {
    httpDeps: {
      nativeFreeCreations: {
        internalToken: env.INTERNAL_API_TOKEN,
        access,
        creations: new NativeFreeCreationsService({
          access,
          creations: new DrizzleCanonicalLearningCreationsRepository(db, clock),
        }),
      },
    },
  }
}
