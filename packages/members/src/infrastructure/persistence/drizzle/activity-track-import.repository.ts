import {
  type ActivityTrackImportPreview,
  ActivityTrackImportPreviewSchema,
  ActivityTrackImportResultSchema,
  type ApplyActivityTrackImportCommand,
  type PreviewActivityTrackImportCommand,
} from '@sistemazero/core/activity-manifests'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { learningAreaCoversBand } from '@sistemazero/core/band-authoring'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, inArray, sql } from 'drizzle-orm'
import type { ActivityTrackImportRepository } from '../../../application/activity-library/activity-track-import.service'
import { ActivityManifestError } from '../../../domain/activity-library/errors'
import { canonicalJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import {
  activityLibraryOperations,
  editorialTrackItems,
  editorialTracks,
  learningAreas,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Binding = {
  key: string
  activityId: string
  libraryId: string
  libraryTitle: string
  libraryState: string
  libraryVersion: number
  bindingVersion: number
  currentRevisionId: string | null
  draftVersion: number | null
  draftState: string | null
  ageBand: AgeBand | null
  reserved: boolean
  available: boolean
  withdrawn: boolean
}
const hash = (value: unknown) => sha256Hex(canonicalJson(value))
function trackId(namespace: string, key: string, libraries: readonly string[]) {
  const h = hash(['activity-track-import-v1', namespace, key, [...libraries].sort()])
  const v = ((Number.parseInt(h[16] ?? '0', 16) & 3) | 8).toString(16)
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${v}${h.slice(17, 20)}-${h.slice(20, 32)}`
}
const conflict = (message: string) =>
  new ActivityManifestError('ACTIVITY_MANIFEST_CONFLICT', message)
const stale = () =>
  new ActivityManifestError(
    'ACTIVITY_MANIFEST_PREVIEW_STALE',
    'Os itens ou as trilhas mudaram. Confira o índice novamente antes de importar.',
  )
type Plan = {
  view: ActivityTrackImportPreview
  bindings: Binding[]
  entries: {
    key: string
    id: string
    name: string
    objective: string
    ageBand: Exclude<AgeBand, 'realizador'> | null
    activityIds: string[]
    existing: boolean
  }[]
}

export class DrizzleActivityTrackImportRepository implements ActivityTrackImportRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  private async plan(tx: Tx, command: PreviewActivityTrackImportCommand): Promise<Plan> {
    const namespace = command.index.sourceNamespace
    const bindings = [
      ...(await tx.execute<Binding>(sql`
      select b.source_key as key,b.activity_id as "activityId",b.library_id as "libraryId",
        l.title as "libraryTitle",l.state as "libraryState",l.version as "libraryVersion",
        b.version as "bindingVersion",a.current_revision_id as "currentRevisionId",
        d.version as "draftVersion",d.state as "draftState",
        coalesce(r.content,d.content) is not null as available,w.revision_id is not null as withdrawn,
        coalesce(r.content,d.content)->'record'->>'ageBand' as "ageBand",
        coalesce((coalesce(r.content,d.content)->'learning'->>'sourceKind')='assessment-bank',false)
          or exists(select 1 from jsonb_array_elements(coalesce(coalesce(r.content,d.content)->'variants','[]'::jsonb)) v
            where v->'interactionPolicy'->>'mode'='assessment') as reserved
      from members.activity_manifest_activities b
      join members.activity_libraries l on l.id=b.library_id
      join members.activities a on a.id=b.activity_id
      left join members.activity_revisions r on r.id=a.current_revision_id
      left join members.activity_revision_withdrawals w on w.revision_id=r.id
      left join lateral (select d.* from members.activity_drafts d where d.activity_id=a.id
        order by d.updated_at desc,d.id desc limit 1) d on true
      where b.source_namespace=${namespace}
      order by b.library_id,b.source_key limit 10001`)),
    ]
    if (bindings.length > 10000)
      throw conflict('Muitos vínculos para esta origem. Escolha um conjunto menor de bibliotecas.')
    const libraries = [
      ...new Map(
        bindings.map((b) => [b.libraryId, { id: b.libraryId, title: b.libraryTitle }]),
      ).values(),
    ]
    if (libraries.length > 100)
      throw conflict('Esta origem tem mais de 100 destinos. Revise os vínculos antes de importar.')
    const selected = new Set(command.libraryIds ?? libraries.map((l) => l.id))
    if ([...selected].some((id) => !libraries.some((l) => l.id === id)))
      throw conflict('Uma biblioteca escolhida não possui atividades desta origem.')
    const chosen = bindings.filter((b) => selected.has(b.libraryId))
    const area = (
      await tx.select().from(learningAreas).where(eq(learningAreas.slug, 'matematica'))
    )[0]
    const entries: Plan['entries'] = []
    const views: ActivityTrackImportPreview['tracks'] = []
    const existingFacts: unknown[] = []
    for (const track of command.index.tracks) {
      const byKey = new Map(
        track.activityKeys.map((key) => [key, chosen.filter((b) => b.key === key)]),
      )
      const missingKeys = track.activityKeys.filter((key) => !byKey.get(key)?.length)
      const ambiguousKeys = track.activityKeys.filter((key) => (byKey.get(key)?.length ?? 0) > 1)
      const resolved = track.activityKeys.flatMap((key) =>
        byKey.get(key)?.length === 1 ? [byKey.get(key)![0]!] : [],
      )
      const reservedKeys = resolved.filter((b) => b.reserved).map((b) => b.key)
      const differentBandKeys = resolved
        .filter((b) => b.ageBand !== track.ageBand)
        .map((b) => b.key)
      const bands = new Set(resolved.map((b) => b.ageBand))
      const onlyBand = bands.size === 1 ? [...bands][0] : null
      const ageBand = onlyBand && onlyBand !== 'realizador' ? onlyBand : null
      const id = trackId(namespace, track.id, [...new Set(resolved.map((b) => b.libraryId))])
      const existing = (
        await tx.select().from(editorialTracks).where(eq(editorialTracks.id, id))
      )[0]
      existingFacts.push(existing ?? null)
      const blocked =
        missingKeys.length > 0 ||
        ambiguousKeys.length > 0 ||
        reservedKeys.length > 0 ||
        resolved.some(
          (b) =>
            !b.available ||
            b.withdrawn ||
            b.ageBand === 'realizador' ||
            b.libraryState === 'archived' ||
            (!b.currentRevisionId && b.draftState === 'archived'),
        ) ||
        !area ||
        area.archivedAt !== null ||
        area.audience === 'parents' ||
        (ageBand !== null && !learningAreaCoversBand(area, ageBand))
      views.push({
        key: track.id,
        trackId: id,
        title: track.title,
        suggestedBand: track.ageBand,
        ageBand,
        status: blocked ? 'blocked' : existing ? 'existing' : 'create',
        itemCount: track.activityKeys.length,
        existingTitle: existing?.name ?? null,
        existingStatus: existing?.status ?? null,
        missingKeys,
        ambiguousKeys,
        reservedKeys,
        differentBandKeys,
      })
      entries.push({
        key: track.id,
        id,
        name: track.title,
        objective: track.description,
        ageBand,
        activityIds: resolved.map((b) => b.activityId),
        existing: Boolean(existing),
      })
    }
    const fingerprint = hash({
      index: command.index,
      selected: [...selected].sort(),
      bindings: chosen,
      existing: existingFacts,
      area: area ?? null,
    })
    return {
      bindings: chosen,
      entries,
      view: ActivityTrackImportPreviewSchema.parse({
        fingerprint,
        sourceNamespace: namespace,
        canApply: views.every((v) => v.status !== 'blocked'),
        libraries: libraries.map((l) => ({ ...l, selected: selected.has(l.id) })),
        tracks: views,
      }),
    }
  }

  preview(command: PreviewActivityTrackImportCommand) {
    return this.db.transaction(async (tx) => (await this.plan(tx, command)).view, {
      isolationLevel: 'repeatable read',
      accessMode: 'read only',
    })
  }

  apply(actorId: string, command: ApplyActivityTrackImportCommand) {
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`activity-operation:${command.operationId}`},0))`,
      )
      const fingerprint = hash(command)
      const old = (
        await tx
          .select()
          .from(activityLibraryOperations)
          .where(eq(activityLibraryOperations.requestId, command.operationId))
      )[0]
      if (old) {
        if (
          old.kind !== 'import_activity_tracks' ||
          old.actorId !== actorId ||
          old.fingerprint !== fingerprint
        )
          throw new ActivityManifestError(
            'ACTIVITY_MANIFEST_OPERATION_CONFLICT',
            'Esta operação já pertence a outro pedido.',
          )
        return ActivityTrackImportResultSchema.parse((old.result as { receipt?: unknown }).receipt)
      }
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`activity-track-import:${command.index.sourceNamespace}`},0))`,
      )
      // The ordinary draft/publication writer locks the library before its activity/draft.
      const libraries = await tx.execute<{ id: string }>(sql`select distinct library_id as id
        from members.activity_manifest_activities where source_namespace=${command.index.sourceNamespace}
        ${
          command.libraryIds
            ? sql`and library_id in (${
                command.libraryIds.length
                  ? sql.join(
                      command.libraryIds.map((id) => sql`${id}::uuid`),
                      sql`,`,
                    )
                  : sql`null`
              })`
            : sql``
        }
        order by library_id`)
      if (libraries.length)
        await tx.execute(sql`select id from members.activity_libraries
        where id in (${sql.join(
          libraries.map((l) => sql`${l.id}::uuid`),
          sql`,`,
        )}) order by id for share`)
      await tx.execute(
        sql`select slug from members.learning_areas where slug='matematica' for share`,
      )
      const plan = await this.plan(tx, command)
      if (plan.view.fingerprint !== command.expectedFingerprint) throw stale()
      if (!plan.view.canApply)
        throw conflict('Resolva os itens ausentes, repetidos ou reservados antes de importar.')
      const existingIds = plan.entries.filter((e) => e.existing).map((e) => e.id)
      if (existingIds.length)
        await tx
          .select()
          .from(editorialTracks)
          .where(inArray(editorialTracks.id, existingIds))
          .for('share')
      // Re-read after locks; a normal editor cannot be silently overwritten or race this preview.
      if ((await this.plan(tx, command)).view.fingerprint !== command.expectedFingerprint)
        throw stale()
      const now = this.clock()
      const [last] = await tx.execute<{
        position: number
      }>(sql`select coalesce(max(sort_order),-1)::int as position
        from members.editorial_tracks where audience='kids'`)
      let position = (last?.position ?? -1) + 1
      for (const entry of plan.entries) {
        if (entry.existing) continue
        await tx.insert(editorialTracks).values({
          id: entry.id,
          name: entry.name,
          objective: entry.objective,
          audience: 'kids',
          areaSlug: 'matematica',
          ageBand: entry.ageBand,
          status: 'draft',
          featured: false,
          sortOrder: position++,
          createdByUserId: actorId,
          createdAt: now,
          updatedAt: now,
          goals: [],
        })
        await tx.insert(editorialTrackItems).values(
          entry.activityIds.map((activityId, index) => ({
            trackId: entry.id,
            kind: 'activity' as const,
            courseId: null,
            activityId,
            position: index,
            challenge: false,
          })),
        )
      }
      const result = ActivityTrackImportResultSchema.parse({
        operationId: command.operationId,
        tracks: plan.entries.map((e) => ({
          key: e.key,
          trackId: e.id,
          status: e.existing ? 'kept' : 'created',
          itemCount: e.activityIds.length,
        })),
      })
      await tx.insert(activityLibraryOperations).values({
        requestId: command.operationId,
        kind: 'import_activity_tracks',
        actorId,
        fingerprint,
        result: { receipt: result, index: command.index },
        createdAt: now,
      })
      return result
    })
  }
}
