import type { GatewayConfigInput } from './gateway-config.schema'
import { nativeFreeCreationsGatewayRoutes } from './native-free-creations-routes'
import {
  SCHOOL_LESSON_CREATION_OPERATIONS,
  SCHOOL_LESSON_CREATION_TOOLS,
} from './school-lesson-creations-routes'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

const SMALL_BODY_BYTES = 16 * 1024
/** As páginas atestadas do Pinta (o mesmo teto do Pinta de sempre e do Members). */
export const CANONICAL_PINTA_PROOF_BODY_BYTES = 2 * 1024 * 1024

/** O grafo causal canônico do Pinta, ao lado do NativeFree, com o teto de cada caminho. */
export const CANONICAL_PINTA_CAUSAL_PATHS = [
  ['graph/page', SMALL_BODY_BYTES],
  ['graph/item', SMALL_BODY_BYTES],
  ['units/reserve', CANONICAL_PINTA_PROOF_BODY_BYTES],
  ['units/status', SMALL_BODY_BYTES],
  ['units/member', SMALL_BODY_BYTES],
  ['units/attest', CANONICAL_PINTA_PROOF_BODY_BYTES],
  ['units/commit', SMALL_BODY_BYTES],
  ['units/abort', SMALL_BODY_BYTES],
  ['backfill/ticket', SMALL_BODY_BYTES],
  ['backfill/attest', CANONICAL_PINTA_PROOF_BODY_BYTES],
] as const

const memberShellOnly = (): Route['auth'] => ({
  required: true,
  mode: 'any',
  strategies: ['hmac'],
  allowedConsumers: ['member-shell'],
})

/**
 * Virada, lote V5: os transportes canônicos de todo sujeito na borda, escuros antes da V7 (o
 * Members recusa fora de `canonical` com a semântica do V1; o perfil da escola segue a regra dele
 * nos rascunhos da aula). Todas são privadas do BFF: só `POST`, só o HMAC do consumidor
 * `member-shell` (que confere a sessão antes), o token interno do Members e nenhuma aceita JWT, então
 * a política do Kids não as alcança e não há papel a conferir aqui. O limite é por sujeito do corpo.
 *
 * - As ferramentas livres (NativeFree, 24 rotas): o registro preparado de antes.
 * - O grafo causal canônico do Pinta: `/members/internal/free-creations/{learner,adult}/pinta/*`.
 * - Os rascunhos da aula para todo sujeito: `/members/internal/lesson-creations/<ferramenta>/:blockId/*`,
 *   cada ferramenta no seu caminho literal, limitados pelo `subjectId` do corpo (o Members confere
 *   que é o sujeito do ator).
 */
export function canonicalCreationsGatewayRoutes(transforms: Route['transforms']): Route[] {
  const pinta = (['learner', 'adult'] as const).flatMap((kind) =>
    CANONICAL_PINTA_CAUSAL_PATHS.map(
      ([path, maxBodyBytes]): Route => ({
        id: `members-canonical-pinta-causal-${kind}-${path.replace('/', '-')}`,
        methods: ['POST'],
        pathPattern: `/members/internal/free-creations/${kind}/pinta/${path}`,
        service: 'members',
        auth: memberShellOnly(),
        transforms,
        telemetry: 'protected',
        maxBodyBytes,
        rateLimit: {
          max: 600,
          windowMs: 60_000,
          by: 'json-field',
          field: kind === 'learner' ? 'actor.actor.profileId' : 'actor.accountId',
        },
      }),
    ),
  )
  const lessons: Route[] = []
  for (const tool of SCHOOL_LESSON_CREATION_TOOLS)
    for (const [operation, maxBodyBytes] of Object.entries(SCHOOL_LESSON_CREATION_OPERATIONS))
      lessons.push({
        id: `members-internal-lesson-creations-${tool}-${operation}`,
        methods: ['POST'],
        pathPattern: `/members/internal/lesson-creations/${tool}/:blockId/${operation}`,
        service: 'members',
        auth: memberShellOnly(),
        transforms,
        telemetry: 'protected',
        timeoutMs: 15_000,
        maxBodyBytes,
        rateLimit: {
          max: operation === 'remove' ? 30 : 120,
          windowMs: 60_000,
          by: 'json-field',
          field: 'subjectId',
        },
      })
  return [...nativeFreeCreationsGatewayRoutes(transforms), ...pinta, ...lessons]
}
