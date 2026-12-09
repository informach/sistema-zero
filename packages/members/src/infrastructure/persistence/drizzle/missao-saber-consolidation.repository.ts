import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, inArray, or, sql } from 'drizzle-orm'
import { z } from 'zod'
import { canonicalJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import {
  activities,
  activityDrafts,
  activityLibraries,
  activityLibraryOperations,
  activityManifestActivities,
  activityManifestLibraries,
  activityPreviews,
} from './schema'
import { transientSqlFailure } from './transient-sql-failure'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
const bands = ['explorador', 'construtor', 'inventor'] as const
export type MissaoSaberConsolidationBand = (typeof bands)[number]
const pilotNamespace = 'informach.missao-saber'
const collectionNamespace = 'informach.missao-saber.acervo'
const kind = 'missao-saber.consolidate'

export const MISSAO_SABER_CONSOLIDATION = [
  {
    band: 'explorador',
    sourceKey: 'missao-saber-explorador',
    targetKey: 'missao-saber-acervo-explorador',
    activityKeys: [
      'missao-saber-explorador-explicar-caminho',
      'missao-saber-explorador-de-as-instrucoes',
      'missao-saber-explorador-bloco-repete',
    ],
  },
  {
    band: 'construtor',
    sourceKey: 'missao-saber-construtor',
    targetKey: 'missao-saber-acervo-construtor',
    activityKeys: [
      'missao-saber-construtor-conferir-regra',
      'missao-saber-construtor-tentar-voltar',
      'missao-saber-construtor-figuras-crescem',
    ],
  },
  {
    band: 'inventor',
    sourceKey: 'missao-saber-inventor',
    targetKey: 'missao-saber-acervo-inventor',
    activityKeys: [
      'missao-saber-inventor-passos-independentes',
      'missao-saber-inventor-desvie-bloqueio',
      'missao-saber-inventor-maquina-instrucoes',
    ],
  },
] as const

const selectionSchema = z
  .array(z.enum(bands))
  .min(1)
  .max(3)
  .refine((values) => new Set(values).size === values.length, 'Faixa repetida.')
const fingerprintSchema = z.string().regex(/^[a-f0-9]{64}$/)
const resultSchema = z.object({
  operationId: IdentityUuidSchema,
  fingerprint: fingerprintSchema,
  consolidated: z.array(
    z.object({
      band: z.enum(bands),
      sourceLibraryId: IdentityUuidSchema,
      targetLibraryId: IdentityUuidSchema,
      activityIds: z.array(IdentityUuidSchema),
      sourceVersion: z.number().int().positive(),
      targetVersion: z.number().int().positive(),
    }),
  ),
})
export type MissaoSaberConsolidationResult = z.infer<typeof resultSchema>
export type MissaoSaberConsolidationBlocker = {
  code: string
  band: MissaoSaberConsolidationBand | null
  message: string
}
export type MissaoSaberConsolidationPreview = {
  fingerprint: string
  bands: MissaoSaberConsolidationBand[]
  canApply: boolean
  blockers: MissaoSaberConsolidationBlocker[]
  pairs: {
    band: MissaoSaberConsolidationBand
    sourceKey: string
    targetKey: string
    sourceLibraryId: string | null
    targetLibraryId: string | null
    activityIds: string[]
    sourceVersionAfter: number | null
    targetVersionAfter: number | null
  }[]
}
export class MissaoSaberConsolidationError extends Error {
  constructor(
    readonly code:
      | 'INVALID_COMMAND'
      | 'OPERATION_CONFLICT'
      | 'STALE_PREVIEW'
      | 'BLOCKED'
      | 'CATALOG_BUSY',
    message: string,
    readonly blockers: readonly MissaoSaberConsolidationBlocker[] = [],
  ) {
    super(message)
    this.name = 'MissaoSaberConsolidationError'
  }
}

function selection(value: readonly MissaoSaberConsolidationBand[] | undefined) {
  const parsed = selectionSchema.safeParse(value ?? bands)
  if (!parsed.success)
    throw new MissaoSaberConsolidationError(
      'INVALID_COMMAND',
      'Escolha faixas distintas do piloto.',
    )
  return bands.filter((band) => parsed.data.includes(band))
}
const hash = (value: unknown) => sha256Hex(canonicalJson(JSON.parse(JSON.stringify(value))))
const unique = (values: readonly string[]) => [...new Set(values)].sort()

/**
 * Operação editorial restrita aos rascunhos do piloto. Não é uma migração de publicação,
 * licença ou histórico. A identidade das atividades e todo conteúdo permanecem iguais.
 */
export class DrizzleMissaoSaberConsolidationRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  async preview(command: { bands?: readonly MissaoSaberConsolidationBand[] } = {}) {
    const chosen = selection(command.bands)
    return this.db.transaction(async (tx) => (await this.plan(tx, chosen, false)).view, {
      isolationLevel: 'repeatable read',
      accessMode: 'read only',
    })
  }

  async apply(
    actorId: string,
    command: {
      operationId: string
      expectedFingerprint: string
      bands?: readonly MissaoSaberConsolidationBand[]
    },
  ): Promise<MissaoSaberConsolidationResult> {
    const actor = IdentityUuidSchema.safeParse(actorId)
    const operation = IdentityUuidSchema.safeParse(command.operationId)
    const expected = fingerprintSchema.safeParse(command.expectedFingerprint)
    if (!actor.success || !operation.success || !expected.success)
      throw new MissaoSaberConsolidationError(
        'INVALID_COMMAND',
        'Aplicar exige ator e operação UUID válidos e a impressão da prévia.',
      )
    const chosen = selection(command.bands)
    const requestHash = hash({ kind, bands: chosen, expectedFingerprint: expected.data })
    return this.db
      .transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`activity-library-op:${operation.data}`}, 0))`,
        )
        const [previous] = await tx
          .select()
          .from(activityLibraryOperations)
          .where(eq(activityLibraryOperations.requestId, operation.data))
        if (previous) {
          if (
            previous.kind !== kind ||
            previous.actorId !== actor.data ||
            previous.fingerprint !== requestHash
          )
            throw new MissaoSaberConsolidationError(
              'OPERATION_CONFLICT',
              'A operação já foi usada com outro ator, conjunto de faixas ou prévia.',
            )
          return resultSchema.parse(previous.result)
        }
        // O importador dos nove itens usa esta mesma trava ANTES das bibliotecas.
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('missao-saber-pilot-consolidation', 0))`,
        )
        const { view } = await this.plan(tx, chosen, true)
        if (view.fingerprint !== expected.data)
          throw new MissaoSaberConsolidationError(
            'STALE_PREVIEW',
            'O acervo mudou depois da prévia. Gere e confira uma nova prévia.',
          )
        if (!view.canApply)
          throw new MissaoSaberConsolidationError(
            'BLOCKED',
            'Há pendências que exigem revisão; nenhuma biblioteca foi alterada.',
            view.blockers,
          )
        const now = this.clock()
        const consolidated: MissaoSaberConsolidationResult['consolidated'] = []
        for (const pair of view.pairs) {
          const sourceId = pair.sourceLibraryId!
          const targetId = pair.targetLibraryId!
          await tx
            .update(activities)
            .set({ libraryId: targetId, updatedAt: now })
            .where(inArray(activities.id, pair.activityIds))
          await tx
            .update(activityManifestActivities)
            .set({
              libraryId: targetId,
              version: sql`${activityManifestActivities.version} + 1`,
              updatedAt: now,
            })
            .where(eq(activityManifestActivities.libraryId, sourceId))
          await tx
            .update(activityManifestLibraries)
            .set({
              libraryId: targetId,
              version: sql`${activityManifestLibraries.version} + 1`,
              updatedAt: now,
            })
            .where(eq(activityManifestLibraries.libraryId, sourceId))
          await tx
            .update(activityLibraries)
            .set({
              state: 'archived',
              version: pair.sourceVersionAfter!,
              updatedBy: actor.data,
              updatedAt: now,
            })
            .where(eq(activityLibraries.id, sourceId))
          await tx
            .update(activityLibraries)
            .set({ version: pair.targetVersionAfter!, updatedBy: actor.data, updatedAt: now })
            .where(eq(activityLibraries.id, targetId))
          consolidated.push({
            band: pair.band,
            sourceLibraryId: sourceId,
            targetLibraryId: targetId,
            activityIds: pair.activityIds,
            sourceVersion: pair.sourceVersionAfter!,
            targetVersion: pair.targetVersionAfter!,
          })
        }
        const result = resultSchema.parse({
          operationId: operation.data,
          fingerprint: expected.data,
          consolidated,
        })
        await tx.insert(activityLibraryOperations).values({
          requestId: operation.data,
          kind,
          actorId: actor.data,
          fingerprint: requestHash,
          result,
          createdAt: now,
        })
        return result
      })
      .catch((error: unknown) => {
        if (transientSqlFailure(error))
          throw new MissaoSaberConsolidationError(
            'CATALOG_BUSY',
            'O catálogo está em uso ou a conferência excedeu o prazo. Nada foi consolidado; gere outra prévia na janela editorial.',
          )
        throw error
      })
  }

  private async plan(tx: Tx, chosen: MissaoSaberConsolidationBand[], lock: boolean) {
    if (lock)
      await tx.execute(sql`lock table members.activity_manifest_activities,
        members.activity_manifest_libraries in share mode nowait`)
    const mappings = MISSAO_SABER_CONSOLIDATION.filter((row) => chosen.includes(row.band))
    const sourceKeys = mappings.map((row) => row.sourceKey)
    const targetKeys = mappings.map((row) => row.targetKey)
    const activityKeys = mappings.flatMap((row) => [...row.activityKeys])
    const origins = await tx
      .select()
      .from(activityManifestLibraries)
      .where(
        or(
          and(
            eq(activityManifestLibraries.sourceNamespace, pilotNamespace),
            inArray(activityManifestLibraries.sourceKey, sourceKeys),
          ),
          and(
            eq(activityManifestLibraries.sourceNamespace, collectionNamespace),
            inArray(activityManifestLibraries.sourceKey, targetKeys),
          ),
        ),
      )
      .orderBy(
        asc(activityManifestLibraries.libraryId),
        asc(activityManifestLibraries.sourceNamespace),
        asc(activityManifestLibraries.sourceKey),
      )
    const libraryQuery = tx
      .select()
      .from(activityLibraries)
      .where(
        or(
          inArray(activityLibraries.slug, [...sourceKeys, ...targetKeys]),
          inArray(activityLibraries.id, unique(origins.map((row) => row.libraryId))),
        ),
      )
      .orderBy(asc(activityLibraries.id))
    const libraries = await (lock ? libraryQuery.for('update', { noWait: true }) : libraryQuery)
    const libraryIds = libraries.map((row) => row.id)
    const activityQuery = tx
      .select()
      .from(activities)
      .where(inArray(activities.libraryId, libraryIds))
      .orderBy(asc(activities.id))
    const activityRows = await (lock
      ? activityQuery.for('update', { noWait: true })
      : activityQuery)
    const activityIds = activityRows.map((row) => row.id)
    const draftQuery = tx
      .select()
      .from(activityDrafts)
      .where(inArray(activityDrafts.activityId, activityIds))
      .orderBy(asc(activityDrafts.id))
    const drafts = await (lock ? draftQuery.for('update', { noWait: true }) : draftQuery)
    const libraryBindingQuery = tx
      .select()
      .from(activityManifestLibraries)
      .where(inArray(activityManifestLibraries.libraryId, libraryIds))
      .orderBy(
        asc(activityManifestLibraries.libraryId),
        asc(activityManifestLibraries.sourceNamespace),
        asc(activityManifestLibraries.sourceKey),
      )
    const libraryBindings = await (lock
      ? libraryBindingQuery.for('update', { noWait: true })
      : libraryBindingQuery)
    const bindingQuery = tx
      .select()
      .from(activityManifestActivities)
      .where(
        or(
          inArray(activityManifestActivities.libraryId, libraryIds),
          inArray(activityManifestActivities.activityId, activityIds),
          and(
            eq(activityManifestActivities.sourceNamespace, pilotNamespace),
            inArray(activityManifestActivities.sourceKey, activityKeys),
          ),
        ),
      )
      .orderBy(
        asc(activityManifestActivities.libraryId),
        asc(activityManifestActivities.sourceNamespace),
        asc(activityManifestActivities.sourceKey),
      )
    const bindings = await (lock ? bindingQuery.for('update', { noWait: true }) : bindingQuery)
    const previews = await tx
      .select({
        id: activityPreviews.id,
        draftId: activityPreviews.draftId,
        libraryVersion: activityPreviews.libraryVersion,
        draftVersion: activityPreviews.draftVersion,
        contentSha256: activityPreviews.contentSha256,
      })
      .from(activityPreviews)
      .where(
        inArray(
          activityPreviews.draftId,
          drafts.map((row) => row.id),
        ),
      )
      .orderBy(asc(activityPreviews.id))
    const references = await this.references(
      tx,
      libraryIds,
      activityIds,
      [...sourceKeys, ...targetKeys],
      lock,
    )
    const blockers: MissaoSaberConsolidationBlocker[] = []
    const block = (code: string, band: MissaoSaberConsolidationBand | null, message: string) =>
      blockers.push({ code, band, message })
    for (const ref of references.matches)
      block(
        'EXISTING_REFERENCE',
        null,
        `Há vínculo ou histórico em members.${ref.tableName}.${ref.columnName}. Exige revisão específica.`,
      )
    const pairs: MissaoSaberConsolidationPreview['pairs'] = []
    for (const mapping of mappings) {
      const sourceOrigins = libraryBindings.filter(
        (row) => row.sourceNamespace === pilotNamespace && row.sourceKey === mapping.sourceKey,
      )
      const targetOrigins = libraryBindings.filter(
        (row) => row.sourceNamespace === collectionNamespace && row.sourceKey === mapping.targetKey,
      )
      const source =
        sourceOrigins.length === 1
          ? libraries.find((row) => row.id === sourceOrigins[0]!.libraryId)
          : undefined
      const target =
        targetOrigins.length === 1
          ? libraries.find((row) => row.id === targetOrigins[0]!.libraryId)
          : undefined
      if (!source || !target)
        block(
          'IDENTITY_UNRESOLVED',
          mapping.band,
          'Origem e destino precisam de identidade única já importada.',
        )
      if (source && target && source.id === target.id)
        block(
          'ALREADY_CONSOLIDATED',
          mapping.band,
          'A origem já aponta para o destino. Reutilize a operação original para replay.',
        )
      if (
        (source && source.slug !== mapping.sourceKey) ||
        (target && target.slug !== mapping.targetKey)
      )
        block(
          'IDENTITY_MISMATCH',
          mapping.band,
          'A identidade editorial aponta para um endereço inesperado.',
        )
      for (const row of [source, target]) {
        if (row && (row.state !== 'draft' || row.publishedAt !== null))
          block(
            'NOT_UNPUBLISHED_DRAFT',
            mapping.band,
            `${row.slug} não é um rascunho nunca publicado. A consolidação fica pendente.`,
          )
      }
      const pairActivities = activityRows.filter(
        (row) => row.libraryId === source?.id || row.libraryId === target?.id,
      )
      const sourceActivities = activityRows.filter((row) => row.libraryId === source?.id)
      const sourceBindings = bindings.filter((row) => row.libraryId === source?.id)
      const sourceLibraryBindings = libraryBindings.filter((row) => row.libraryId === source?.id)
      if (source && sourceLibraryBindings.length !== 1)
        block(
          'UNEXPECTED_LIBRARY_BINDING',
          mapping.band,
          'A origem tem outras identidades de biblioteca. Não é seguro transferi-las automaticamente.',
        )
      if (source && (sourceActivities.length !== 3 || sourceBindings.length !== 3))
        block(
          'UNEXPECTED_PILOT_CONTENT',
          mapping.band,
          'A origem precisa conter exatamente as três atividades conhecidas do piloto.',
        )
      for (const key of mapping.activityKeys) {
        const matching = bindings.filter(
          (row) => row.sourceNamespace === pilotNamespace && row.sourceKey === key,
        )
        if (
          matching.length !== 1 ||
          matching[0]!.libraryId !== source?.id ||
          !sourceActivities.some((row) => row.id === matching[0]!.activityId)
        )
          block(
            'ACTIVITY_IDENTITY_COLLISION',
            mapping.band,
            `A atividade ${key} está ausente, duplicada ou vinculada fora da origem.`,
          )
      }
      for (const row of pairActivities) {
        if (row.currentRevisionId !== null)
          block(
            'CURRENT_REVISION',
            mapping.band,
            'Existe atividade com revisão atual; o histórico precisa ser preservado por outro procedimento.',
          )
        const draft = drafts.find((item) => item.activityId === row.id)
        if (draft?.state !== 'active' || draft.contentSha256 !== hash(draft.content))
          block(
            'DRAFT_INCONSISTENT',
            mapping.band,
            'Existe atividade sem rascunho ativo íntegro. Revise a autoria antes de consolidar.',
          )
        const binding = bindings.find((item) => item.activityId === row.id)
        if (binding && binding.libraryId !== row.libraryId)
          block(
            'ACTIVITY_BINDING_MISMATCH',
            mapping.band,
            'A atividade e sua identidade editorial apontam para bibliotecas diferentes.',
          )
      }
      for (const binding of bindings.filter(
        (row) => row.libraryId === source?.id || row.libraryId === target?.id,
      )) {
        if (
          !pairActivities.some(
            (row) => row.id === binding.activityId && row.libraryId === binding.libraryId,
          )
        )
          block(
            'ACTIVITY_BINDING_MISMATCH',
            mapping.band,
            'Uma identidade editorial aponta para uma atividade fora da biblioteca declarada.',
          )
      }
      const pairDraftIds = new Set(
        drafts
          .filter((row) => pairActivities.some((item) => item.id === row.activityId))
          .map((row) => row.id),
      )
      // Uma prévia do piloto pode ter uma versão MAIOR que a versão atual do destino.
      const nextVersion =
        Math.max(
          source?.version ?? 0,
          target?.version ?? 0,
          ...previews
            .filter((row) => pairDraftIds.has(row.draftId))
            .map((row) => row.libraryVersion),
        ) + 1
      if (!Number.isSafeInteger(nextVersion) || nextVersion > 2_147_483_647)
        block(
          'VERSION_EXHAUSTED',
          mapping.band,
          'Não há uma próxima versão válida para invalidar as prévias existentes.',
        )
      pairs.push({
        band: mapping.band,
        sourceKey: mapping.sourceKey,
        targetKey: mapping.targetKey,
        sourceLibraryId: source?.id ?? null,
        targetLibraryId: target?.id ?? null,
        activityIds: sourceActivities.map((row) => row.id),
        sourceVersionAfter: source ? nextVersion : null,
        targetVersionAfter: target ? nextVersion : null,
      })
    }
    const snapshot = {
      planVersion: 1,
      bands: chosen,
      libraries,
      activities: activityRows,
      drafts,
      libraryBindings,
      bindings,
      previews,
      references,
      blockers,
    }
    const view: MissaoSaberConsolidationPreview = {
      fingerprint: hash(snapshot),
      bands: chosen,
      canApply: blockers.length === 0,
      blockers,
      pairs,
    }
    return { view }
  }

  private async references(
    tx: Tx,
    libraryIds: string[],
    activityIds: string[],
    slugs: string[],
    lock: boolean,
  ) {
    // Inventário do catálogo real: novas tabelas com library_id/activity_id não são ignoradas.
    // JSON fica limitado às famílias de direitos, bolsas e histórico; nunca percorre respostas.
    const columns = await tx.execute<{
      tableName: string
      columnName: string
      dataType: string
    }>(sql`
      select c.relname as "tableName", a.attname as "columnName", t.typname as "dataType"
      from pg_catalog.pg_attribute a
      join pg_catalog.pg_class c on c.oid = a.attrelid
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      join pg_catalog.pg_type t on t.oid = a.atttypid
      where n.nspname = 'members' and c.relkind in ('r', 'p')
        and a.attnum > 0 and not a.attisdropped
        and (
          a.attname in ('library_id', 'activity_id')
          or (c.relname in ('editorial_items', 'content_roles')
            and a.attname in ('target_id', 'target_parent_id'))
          or (t.typname in ('json', 'jsonb') and c.relname ~
            '^(access_|scholarship_|purchase_|license_|entitlement|learning_history_|help_|activity_attempt_|activity_guardian_demo_|shared_learning_)')
        )
      order by c.relname, a.attname
    `)
    const allowed = new Set([
      'activities.library_id',
      'activity_manifest_libraries.library_id',
      'activity_manifest_activities.library_id',
      'activity_manifest_activities.activity_id',
      'activity_drafts.activity_id',
      // Trilhas guardam a atividade por UUID: a referência continua válida após a mudança.
      'editorial_track_items.activity_id',
    ])
    const inspected = columns.filter(
      (column) => !allowed.has(`${column.tableName}.${column.columnName}`),
    )
    if (lock && inspected.length) {
      // Concessões manuais e auditorias não travam a biblioteca. SHARE impede novos
      // INSERT/UPDATE/DELETE até o commit; NOWAIT recusa um escritor concorrente sem espera.
      const tables = unique(inspected.map((column) => column.tableName))
      await tx.execute(
        sql`lock table ${sql.join(
          tables.map((table) => sql`${sql.identifier('members')}.${sql.identifier(table)}`),
          sql`, `,
        )} in share mode nowait`,
      )
    }
    const matches: { tableName: string; columnName: string }[] = []
    for (const column of inspected) {
      const table = sql`${sql.identifier('members')}.${sql.identifier(column.tableName)}`
      const field = sql`${sql.identifier(column.columnName)}`
      const json = column.dataType === 'json' || column.dataType === 'jsonb'
      const ids =
        column.columnName === 'library_id'
          ? libraryIds
          : column.columnName === 'activity_id'
            ? activityIds
            : unique([...libraryIds, ...activityIds])
      const terms = json ? unique([...libraryIds, ...activityIds, ...slugs]) : ids
      if (!terms.length) continue
      const predicate = json
        ? sql`lower(${field}::text) like any (array[${sql.join(
            terms.map((id) => sql`${`%${id.toLowerCase()}%`}`),
            sql`, `,
          )}]::text[])`
        : sql`lower(${field}::text) in (${sql.join(
            terms.map((id) => sql`${id.toLowerCase()}`),
            sql`, `,
          )})`
      const [found] = await tx.execute<{ found: boolean }>(
        sql`select exists(select 1 from ${table} where ${predicate}) as found`,
      )
      if (found?.found) matches.push({ tableName: column.tableName, columnName: column.columnName })
    }
    return { columns: [...columns], matches }
  }
}
