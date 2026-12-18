import type { AccessShadowService } from './application/access-rights/access-shadow.service'
import { CanonicalPintaCausalService } from './application/creations/canonical-pinta-causal.service'
import { FreeToolAccessService } from './application/creations/free-tool-access.service'
import { NativeFreeCreationsService } from './application/creations/native-free-creations.service'
import { familyCommerceAuthority } from './family-commerce-coverage.composition'
import { createCurrentLearningActorHttpGateway } from './infrastructure/gateways/current-learning-actor-http.gateway'
import { DrizzleCreationSourceGateReader } from './infrastructure/persistence/drizzle/creation-source-gate'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleFreeToolAccessReader } from './infrastructure/persistence/drizzle/free-tool-access.reader'
import { DrizzleCanonicalLearningCreationsRepository } from './infrastructure/persistence/drizzle/learning-creations.repository'
import { DrizzleLearningPintaCausalRepository } from './infrastructure/persistence/drizzle/learning-pinta-causal.repository'
import { DrizzleSupportPintaCausalReader } from './infrastructure/persistence/drizzle/support-pinta-causal.reader'

/**
 * Virada, lote V5: as ferramentas livres no armazenamento canônico (NativeFree: Estúdio, Pinta e
 * Molda, as intenções numeradas, a paleta e o Estúdio selado) e o grafo causal canônico do Pinta,
 * montados no composition root e escuros antes da V7: as rotas recusam fora de `canonical`
 * (`source`) e os gravadores conferem de novo sob a trava.
 */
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
    reader = new DrizzleFreeToolAccessReader(db, clock, familyCommerceAuthority({ env, clock })),
    source = new DrizzleCreationSourceGateReader(db),
    access = new FreeToolAccessService({
      actors: createCurrentLearningActorHttpGateway({
        includeTeamAccess: true,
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
        source,
        access,
        creations: new NativeFreeCreationsService({
          access,
          creations: new DrizzleCanonicalLearningCreationsRepository(db, clock),
        }),
      },
      canonicalPintaCausal: {
        internalToken: env.INTERNAL_API_TOKEN,
        source,
        causal: new CanonicalPintaCausalService({
          access,
          causal: new DrizzleLearningPintaCausalRepository(db, clock),
        }),
        // Lote V7a: a leitura de suporte do grafo canônico (só leitura, como no V1).
        support: new DrizzleSupportPintaCausalReader(db, clock),
      },
    },
  }
}
