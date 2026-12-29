import {
  STUDIO_SEALED_LEGACY_READER,
  STUDIO_SEALED_STORAGE_READER,
} from '@sistemazero/core/creations/studio-sealed-storage'
import { ForbiddenError } from '@sistemazero/core/http'
import { Elysia, t } from 'elysia'
import type {
  CommitCreationUploadService,
  CompactCreationTombstonesService,
  DeleteCreationService,
  GetCreationDownloadService,
  ListCreationsService,
  ReserveCreationUploadService,
} from '../../../application/creations/creations.service'
import { isLessonCreationTool } from '../../../domain/creations/creation'
import type { CreationSourceModeReader } from '../../../domain/ports/creation-source-mode.port'
import {
  assertInternalCaller,
  isPrivilegedActor,
  resolveAccountId,
  resolveAdultLearnerId,
  resolveCourseSession,
  resolveLearnerSubjectKind,
  resolveUserId,
} from '../auth'
import {
  AudienceQuery,
  CreationCommitBody,
  CreationDeleteBody,
  CreationItemParams,
  CreationListQuery,
  CreationToolParams,
  CreationUploadBody,
} from '../dtos'

const CreationDownloadQuery = t.Object({
  ...AudienceQuery.properties,
  studioReader: t.Optional(
    t.Union([t.Literal(STUDIO_SEALED_STORAGE_READER), t.Literal(STUDIO_SEALED_LEGACY_READER)]),
  ),
})

export interface CreationsRoutesDeps {
  pintaLessonSeal?: Record<
    'kids' | 'adult',
    import('../../../application/creations/pinta-lesson-draft.service').PintaLessonDraftService
  >
  causal?: import('../../../infrastructure/persistence/drizzle/pinta-causal-units.repository').DrizzlePintaCausalRepository
  palette?: {
    repository: Record<
      'kids' | 'adult',
      import('../../../infrastructure/persistence/drizzle/creations.repository').DrizzleCreationsRepository
    >
    clock: () => Date
  }
  studioSeal?: {
    repository: Record<
      'kids' | 'adult',
      import('../../../infrastructure/persistence/drizzle/creations.repository').DrizzleCreationsRepository
    >
    clock: () => Date
    authoring: Pick<
      import('../../../application/studio/free-studio-access.service').FreeStudioAccessService,
      'execute'
    >
  }
  list: ListCreationsService
  reserveUpload: ReserveCreationUploadService
  commitUpload: CommitCreationUploadService
  getDownload: GetCreationDownloadService
  remove: DeleteCreationService
  compactTombstones: CompactCreationTombstonesService
  /** Token interno do gateway (defesa em profundidade). Vazio em dev → checagem desligada. */
  internalToken?: string
  /**
   * Virada, lote V6: a fonte global, só para dizer ao cliente onde as criações dele moram. A lista e
   * a baixa levam `creationSource` fora do `legacy`; em `legacy` (ou sem a porta, ou com a leitura
   * falhando) a resposta é a de sempre.
   */
  source?: CreationSourceModeReader
  adult?: Pick<
    CreationsRoutesDeps,
    'list' | 'reserveUpload' | 'commitUpload' | 'getDownload' | 'remove'
  >
}

/**
 * Rotas do "Guardado na sua conta" (18/08/2026): o ÍNDICE das criações que os
 * editores livres (Estúdio Completo, Pinta) sobem sozinhos. Todas exigem o
 * `x-internal-token` (gateway) + `x-auth-user-id`. O dono é o `user_id` (perfil
 * kids; a conta no adulto) — a linha de outro dono é 404, nunca 403.
 *
 * O blob NÃO passa por aqui (teto de 2 MB da borda): estas rotas devolvem a
 * revisão/chave, e o BFF (member-shell) assina PUT/GET direto no R2 UGC.
 *
 * GATE DE PRODUTO só na RESERVA (escrita): posse do `estudio-completo`/`pinta`
 * pela CONTA. Listar, baixar e apagar o que é seu não exige assinatura ativa — a
 * criança sempre consegue trazer de volta o que já guardou.
 */
/**
 * Virada, lote V6: a leitura de agora mais a fonte do sujeito, lida junto (uma leitura curta da
 * linha de controle, sem trava). `migrating` na pausa e `canonical_subject` depois da virada: o
 * cliente troca para o transporte canônico antes de usar o que o V1 devolveu. Em `legacy`, nada.
 *
 * `explicit` (Multiplayer 6.4, só a baixa com `studioReader`): `legacy` também vem dito, para quem
 * lê distinguir a cópia V1 que é a última da leitura do modo que falhou (sem fonte, e quem precisa
 * da certeza fecha). Os outros leitores seguem como antes.
 */
export async function withCreationSource<T>(
  source: CreationSourceModeReader | undefined,
  read: Promise<T>,
  options: { readonly explicit?: boolean } = {},
): Promise<T> {
  const [result, mode] = await Promise.all([
    read,
    source ? source.mode().catch(() => null) : Promise.resolve(null),
  ])
  const creationSource =
    mode === 'canonical'
      ? 'canonical_subject'
      : mode === 'frozen'
        ? 'migrating'
        : mode === 'legacy' && options.explicit
          ? 'legacy'
          : null
  return creationSource && result && typeof result === 'object'
    ? ({ ...result, creationSource } as T)
    : result
}

export function creationsRoutes(deps: CreationsRoutesDeps) {
  function services(
    audience: 'adult' | 'kids' | undefined,
    headers: Record<string, string | undefined>,
    tool: Parameters<typeof isLessonCreationTool>[0],
  ) {
    if (
      isLessonCreationTool(tool) &&
      (audience === 'adult' || resolveLearnerSubjectKind(headers) === 'adult_account')
    )
      throw new ForbiddenError('Use o transporte atual dos rascunhos adultos.')
    if (audience !== 'adult') return deps
    resolveAdultLearnerId(headers)
    if (!deps.adult) throw new ForbiddenError('Biblioteca adulta indisponível.')
    return deps.adult
  }
  return (
    new Elysia({ prefix: '/members/creations' })
      .onTransform(({ headers }) =>
        assertInternalCaller(headers['x-internal-token'], deps.internalToken),
      )
      // Índice do perfil: itens vivos confirmados + lápides para os outros aparelhos.
      .get(
        '/:tool',
        async ({ headers, params, query }) =>
          withCreationSource(
            deps.source,
            services(query.audience, headers, params.tool).list.execute(
              resolveUserId(headers),
              params.tool,
              {
                ...(query.cursor ? { cursor: query.cursor } : {}),
                ...(query.limit !== undefined ? { limit: query.limit } : {}),
              },
            ),
          ),
        { params: CreationToolParams, query: CreationListQuery },
      )
      // Chamado pelo cron autenticado: remove no máximo um lote de lápides fora da retenção.
      .post('/tombstones/compact', () => deps.compactTombstones.execute())
      // Reserva a próxima revisão (quota + posse) → `{revision, storageKey, bytes}`.
      .post(
        '/:tool/:itemId/upload',
        async ({ headers, params, body, query }) =>
          services(query.audience, headers, params.tool).reserveUpload.execute({
            userId: resolveUserId(headers),
            accountId: resolveAccountId(headers),
            privileged: isPrivilegedActor(headers),
            // Jornada única (J7): o rascunho de fase do adulto no curso da Jornada.
            subjectKind: resolveLearnerSubjectKind(headers),
            session: resolveCourseSession(headers),
            tool: params.tool,
            itemId: params.itemId,
            name: body.name,
            kind: body.kind,
            formatVersion: body.formatVersion ?? 1,
            maxReadFormatVersion: body.maxReadFormatVersion,
            itemUpdatedAt: new Date(body.itemUpdatedAt),
            bytes: body.bytes,
            thumb: body.thumb ?? null,
            ...(body.baseRevision !== undefined ? { baseRevision: body.baseRevision } : {}),
            ...(body.parts ? { parts: body.parts } : {}),
            ...(body.fingerprint ? { fingerprint: body.fingerprint } : {}),
          }),
        { query: AudienceQuery, params: CreationItemParams, body: CreationUploadBody },
      )
      // Confirma a revisão reservada depois do PUT no R2 → `{item, previousStorageKey}`
      // (o BFF apaga a revisão anterior no R2, best-effort).
      .post(
        '/:tool/:itemId/commit',
        async ({ headers, params, body, query }) =>
          services(query.audience, headers, params.tool).commitUpload.execute({
            userId: resolveUserId(headers),
            tool: params.tool,
            itemId: params.itemId,
            revision: body.revision,
            ...(body.verifiedPartHashes ? { verifiedPartHashes: body.verifiedPartHashes } : {}),
            ...(body.verifiedFormatVersion !== undefined
              ? { verifiedFormatVersion: body.verifiedFormatVersion }
              : {}),
            ...(body.uploadedParts ? { uploadedParts: body.uploadedParts } : {}),
          }),
        { query: AudienceQuery, params: CreationItemParams, body: CreationCommitBody },
      )
      // Onde está o blob da revisão corrente (o BFF assina o GET).
      .get(
        '/:tool/:itemId/download',
        async ({ headers, params, query }) =>
          withCreationSource(
            deps.source,
            services(query.audience, headers, params.tool).getDownload.execute(
              resolveUserId(headers),
              params.tool,
              params.itemId,
              query.studioReader
                ? { reader: query.studioReader, accountId: resolveAccountId(headers) }
                : undefined,
              // MP-11 (Passo 2): a pessoa abrindo o próprio projeto do Estúdio (até T + 90 dias).
              { accountId: resolveAccountId(headers), privileged: isPrivilegedActor(headers) },
            ),
            // O leitor selado de agora (o da sala online do Multiplayer) recebe a fonte sempre.
            { explicit: query.studioReader === STUDIO_SEALED_STORAGE_READER },
          ),
        { query: CreationDownloadQuery, params: CreationItemParams },
      )
      // Lixeira lógica (idempotente).
      .delete(
        '/:tool/:itemId',
        async ({ headers, params, body, query }) =>
          services(query.audience, headers, params.tool).remove.execute(
            resolveUserId(headers),
            params.tool,
            params.itemId,
            body.baseRevision,
            body.maxFormatVersion ?? 1,
          ),
        { query: AudienceQuery, params: CreationItemParams, body: CreationDeleteBody },
      )
  )
}
