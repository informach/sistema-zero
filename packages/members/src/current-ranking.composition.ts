import { CurrentRankingService } from './application/gamification/current-ranking.service'
import { PrepareCurrentCohortService } from './application/gamification/prepare-current-cohort.service'
import { readPublicAdultNames } from './application/profiles/public-adult-names'
import type { ProfileIdentity } from './domain/ports/auth-gateway.port'
import { createAuthHttpGateway } from './infrastructure/gateways/auth-http.gateway'
import { createCurrentLearningActorHttpGateway } from './infrastructure/gateways/current-learning-actor-http.gateway'
import { createProfileAgeBandsHttpGateway } from './infrastructure/gateways/profile-age-bands-http.gateway'
import { createRankingCohortFactsHttpGateway } from './infrastructure/gateways/ranking-cohort-facts-http.gateway'
import { DrizzleCurrentRankingRepository } from './infrastructure/persistence/drizzle/current-ranking.repository'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleRankingSelfOnlyReader } from './infrastructure/persistence/drizzle/ranking-self-only.reader'
import { readSubjectDomainOriginsOn } from './infrastructure/persistence/drizzle/subject-domain-origin'
import { EncryptedRankingCursorCodec } from './infrastructure/security/ranking-cursor.codec'

export function createCurrentRanking(input: {
  db: Database
  clock: () => Date
  env: { AUTH_BASE_URL?: string; AUTH_INTERNAL_TOKEN?: string; GATEWAY_HMAC_SECRET: string }
}) {
  const store = new DrizzleCurrentRankingRepository(
    input.db,
    { readOn: readSubjectDomainOriginsOn },
    input.clock,
  )
  const auth = createAuthHttpGateway({
    baseUrl: input.env.AUTH_BASE_URL ?? '',
    internalToken: input.env.AUTH_INTERNAL_TOKEN,
    timeoutMs: 300,
  })
  return new CurrentRankingService({
    identities: async (ids, audience) => {
      if (audience === 'kids') return auth.getProfileIdentities(ids)
      const names = await readPublicAdultNames(auth, ids)
      return new Map(
        ids.map((id) => [
          id,
          { firstName: names.get(id) ?? 'Criador(a)', public: true } satisfies ProfileIdentity,
        ]),
      )
    },
    actors: createCurrentLearningActorHttpGateway({
      baseUrl: input.env.AUTH_BASE_URL,
      internalToken: input.env.AUTH_INTERNAL_TOKEN,
      clock: input.clock,
    }),
    prepare: new PrepareCurrentCohortService(
      store,
      createRankingCohortFactsHttpGateway({
        baseUrl: input.env.AUTH_BASE_URL,
        internalToken: input.env.AUTH_INTERNAL_TOKEN,
      }),
      input.clock,
    ),
    store,
    ages: createProfileAgeBandsHttpGateway({
      baseUrl: input.env.AUTH_BASE_URL,
      internalToken: input.env.AUTH_INTERNAL_TOKEN,
      timeoutMs: 1200,
    }),
    cursors: new EncryptedRankingCursorCodec(`${input.env.GATEWAY_HMAC_SECRET}\0current-cohort-v1`),
    // O adulto sem escolha não aparece para os outros no ranking e na liga (16/12/2026).
    selfOnly: new DrizzleRankingSelfOnlyReader(input.db),
    clock: input.clock,
  })
}
