import {
  PintaCausalAttestationSchema,
  PintaCausalBackfillAttestationSchema,
  PintaCausalReservePageSchema,
} from '@sistemazero/core/creations/pinta-causal'
import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { PedagogicalVerifiedContentSchema } from '@sistemazero/core/pedagogical-events'
import { Elysia } from 'elysia'
import { z } from 'zod'
import type { CanonicalPintaCausalService } from '../../../application/creations/canonical-pinta-causal.service'
import { canonicalCreationSourceRefusal } from '../../../domain/creations/canonical-creation-source'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import type { CreationSourceModeReader } from '../../../domain/ports/creation-source-mode.port'
import { withPrivateLearningStorage } from '../../../infrastructure/persistence/drizzle/private-learning-storage'
import type { DrizzleSupportPintaCausalReader } from '../../../infrastructure/persistence/drizzle/support-pinta-causal.reader'
import { assertInternalCaller, assertMemberShellConsumer } from '../auth'

export type CanonicalPintaCausalRoutesDeps = {
  internalToken: string | undefined
  /** Escuro antes da V7: toda rota recusa fora de `canonical` (como o NativeFree). */
  source: CreationSourceModeReader
  causal: Pick<
    CanonicalPintaCausalService,
    | 'page'
    | 'archivePage'
    | 'galleryPage'
    | 'item'
    | 'archiveItem'
    | 'galleryItem'
    | 'backfillTicket'
    | 'backfillAttest'
    | 'reserve'
    | 'status'
    | 'member'
    | 'attest'
    | 'abort'
    | 'commit'
  >
  /**
   * Virada, lote V7a: a leitura de suporte (`support: true`, só nas leituras), como a porta V1:
   * a sessão de suporte não é sessão própria do aluno no Auth. Sem o leitor, a marca recusa.
   */
  support?: Pick<
    DrizzleSupportPintaCausalReader,
    'page' | 'archivePage' | 'galleryPage' | 'item' | 'archiveItem' | 'galleryItem' | 'status'
  >
}
type Kind = 'learner' | 'adult'

const catalogAudience = z.enum(['kids', 'adult'])
const itemId = z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/)
const epoch = z.string().regex(/^(0|[1-9][0-9]{0,18})$/)
const reader = z.number().int().positive().max(65535)
const revision = z.number().int().positive().max(2147483647)
const opId = z.uuid()
const envelope = <T extends z.ZodType>(input: T) =>
  z.strictObject({ actor: LearningDeliveryActorSchema, input })
/** Lote V7a: só as leituras aceitam a marca da leitura de suporte; as escritas recusam a chave. */
const readEnvelope = <T extends z.ZodType>(input: T) =>
  z.strictObject({
    actor: LearningDeliveryActorSchema,
    input,
    support: z.literal(true).optional(),
  })

const PageBody = readEnvelope(
  z.union([
    z.strictObject({
      catalogAudience,
      epoch: epoch.optional(),
      cursor: itemId.optional(),
      reader,
    }),
    z.strictObject({
      catalogAudience,
      // `gallery`: o seletor da galeria da aula (o mesmo inventário, com a miniatura).
      mode: z.enum(['archive', 'gallery']),
      epoch: epoch.optional(),
      cursor: itemId.optional(),
    }),
  ]),
)
const pinned = { catalogAudience, epoch, itemId, revision }
const ItemBody = readEnvelope(
  z.union([
    z.strictObject({ ...pinned, reader }),
    z.strictObject({ ...pinned, mode: z.literal('archive') }),
    z.strictObject({ catalogAudience, itemId, revision, mode: z.literal('gallery') }),
  ]),
)
const BackfillTicketBody = envelope(z.strictObject({ ...pinned, reader }))
const ReserveBody = z.strictObject({
  actor: LearningDeliveryActorSchema,
  catalogAudience,
  input: PintaCausalReservePageSchema,
})
const AttestBody = z.strictObject({
  actor: LearningDeliveryActorSchema,
  catalogAudience,
  input: PintaCausalAttestationSchema,
  pedagogicalContent: PedagogicalVerifiedContentSchema.optional(),
})
const BackfillAttestBody = z.strictObject({
  actor: LearningDeliveryActorSchema,
  catalogAudience,
  input: PintaCausalBackfillAttestationSchema,
})
const StatusBody = readEnvelope(
  z.strictObject({ catalogAudience, opId, cursor: itemId.optional() }),
)
const MemberBody = envelope(z.strictObject({ catalogAudience, opId, itemId }))
const OperationBody = envelope(z.strictObject({ catalogAudience, opId }))

function decode<T extends { actor: z.infer<typeof LearningDeliveryActorSchema> }>(
  schema: z.ZodType<T>,
  body: unknown,
  kind: Kind,
): T {
  const parsed = schema.safeParse(body)
  if (!parsed.success) throw new ValidationError('Comando privado do Pinta inválido.')
  if (parsed.data.actor.kind !== (kind === 'learner' ? 'learner_profile' : 'adult_account'))
    throw new ValidationError('O ator não corresponde ao caminho da criação.')
  return parsed.data
}

/**
 * Virada, lote V5: o transporte privado do grafo causal do Pinta no armazenamento canônico, para
 * todo sujeito: `/members/internal/free-creations/{learner,adult}/pinta/*`, ao lado do NativeFree.
 * Só o member-shell (HMAC, consumidor `member-shell`, token interno), sem `authorization`, sem
 * `x-auth-*` e sem query. O corpo leva o ator da sessão que o BFF conferiu; o Members resolve a
 * fonte atual no Auth a cada operação. Escuro antes da V7: toda rota recusa fora de `canonical`.
 */
export function canonicalPintaCausalRoutes(deps: CanonicalPintaCausalRoutesDeps) {
  function supportReader() {
    if (!deps.support) throw new AccessDeniedError('A leitura de suporte não está disponível.')
    return deps.support
  }
  function subjectRoutes(kind: Kind) {
    const causal = deps.causal
    const controller = new Elysia({ prefix: `/members/internal/free-creations/${kind}/pinta` })
    controller
      .onRequest(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .onTransform(({ headers, request }) => {
        if (!deps.internalToken?.trim()) throw new LearningIdentityUnavailableError()
        assertInternalCaller(headers['x-internal-token'], deps.internalToken)
        assertMemberShellConsumer(headers['x-consumer-id'])
        if (
          'authorization' in headers ||
          Object.keys(headers).some((name) => name.startsWith('x-auth-'))
        )
          throw new UnauthorizedError('Use somente o comando privado do member-shell.')
        if (new URL(request.url).search)
          throw new ValidationError('Use somente o corpo do comando privado.')
      })
      .onBeforeHandle(async () => {
        const refusal = canonicalCreationSourceRefusal(await deps.source.mode())
        if (refusal) throw refusal
      })
      .onError(({ set }) => {
        set.headers['cache-control'] = 'private, no-store'
      })
      .post('/graph/page', ({ body }) => {
        const c = decode(PageBody, body, kind),
          input = c.input
        // Lote V7a: a leitura de suporte (`support: true`) lê pelo leitor só de leitura.
        const reader = c.support ? supportReader() : causal
        // Um embrulho por ramo: cada leitura tem o tipo dela (a união não infere um só `T`).
        if (!('mode' in input)) return withPrivateLearningStorage(() => reader.page(c.actor, input))
        const query = {
          catalogAudience: input.catalogAudience,
          ...(input.epoch ? { epoch: input.epoch } : {}),
          ...(input.cursor ? { cursor: input.cursor } : {}),
        }
        return input.mode === 'gallery'
          ? withPrivateLearningStorage(() => reader.galleryPage(c.actor, query))
          : withPrivateLearningStorage(() => reader.archivePage(c.actor, query))
      })
      .post('/graph/item', ({ body }) => {
        const c = decode(ItemBody, body, kind),
          input = c.input
        const reader = c.support ? supportReader() : causal
        if (!('mode' in input)) return withPrivateLearningStorage(() => reader.item(c.actor, input))
        if (input.mode === 'gallery')
          return withPrivateLearningStorage(() =>
            reader.galleryItem(c.actor, {
              catalogAudience: input.catalogAudience,
              itemId: input.itemId,
              revision: input.revision,
            }),
          )
        return withPrivateLearningStorage(() =>
          reader.archiveItem(c.actor, {
            catalogAudience: input.catalogAudience,
            epoch: input.epoch,
            itemId: input.itemId,
            revision: input.revision,
          }),
        )
      })
      .post('/units/reserve', ({ body }) => {
        const c = decode(ReserveBody, body, kind)
        return withPrivateLearningStorage(() => causal.reserve(c.actor, c.catalogAudience, c.input))
      })
      .post('/units/status', ({ body }) => {
        const c = decode(StatusBody, body, kind)
        const reader = c.support ? supportReader() : causal
        return withPrivateLearningStorage(() => reader.status(c.actor, c.input))
      })
      .post('/units/member', ({ body }) => {
        const c = decode(MemberBody, body, kind)
        return withPrivateLearningStorage(() => causal.member(c.actor, c.input))
      })
      .post('/units/attest', ({ body }) => {
        const c = decode(AttestBody, body, kind)
        return withPrivateLearningStorage(() =>
          causal.attest(c.actor, c.catalogAudience, c.input, c.pedagogicalContent),
        )
      })
      .post('/units/commit', ({ body }) => {
        const c = decode(OperationBody, body, kind)
        return withPrivateLearningStorage(() => causal.commit(c.actor, c.input))
      })
      .post('/units/abort', ({ body }) => {
        const c = decode(OperationBody, body, kind)
        return withPrivateLearningStorage(() => causal.abort(c.actor, c.input))
      })
      .post('/backfill/ticket', ({ body }) => {
        const c = decode(BackfillTicketBody, body, kind)
        return withPrivateLearningStorage(() => causal.backfillTicket(c.actor, c.input))
      })
      .post('/backfill/attest', ({ body }) => {
        const c = decode(BackfillAttestBody, body, kind)
        return withPrivateLearningStorage(() =>
          causal.backfillAttest(c.actor, c.catalogAudience, c.input),
        )
      })
    return controller
  }
  return new Elysia().use(subjectRoutes('learner')).use(subjectRoutes('adult'))
}
