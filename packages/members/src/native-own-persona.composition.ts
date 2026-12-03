import { NativeOwnPersonaService } from './application/persona/native-own-persona.service'
import { createCurrentLearningActorHttpGateway } from './infrastructure/gateways/current-learning-actor-http.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleNativeOwnPersonaRepository } from './infrastructure/persistence/drizzle/native-own-persona.repository'

export function createNativeOwnPersona(input: {
  db: Database
  clock: () => Date
  env: {
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    AVATAR_PHOTO_URL_PREFIXES: readonly string[]
  }
}) {
  return new NativeOwnPersonaService({
    actors: createCurrentLearningActorHttpGateway({
      baseUrl: input.env.AUTH_BASE_URL,
      internalToken: input.env.AUTH_INTERNAL_TOKEN,
      clock: input.clock,
    }),
    store: new DrizzleNativeOwnPersonaRepository(
      input.db,
      input.clock,
      input.env.AVATAR_PHOTO_URL_PREFIXES,
    ),
    clock: input.clock,
  })
}
