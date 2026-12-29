import { canonicalJson } from '@sistemazero/core/creations'
import { and, eq, inArray, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import {
  CreationHistoryKeySchema,
  creationHistoryKeyText,
} from '../../../domain/creations/creation-history'
import { isPintaPaletteLibraryCreation } from '../../../domain/creations/palette-library'
import {
  type AdminLearningInspectionFrame,
  captureTeamToolUsageInspection,
} from '../../../domain/learning/admin-learning-inspection'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import type {
  AdminSubjectToolUsageReader,
  LocalSubjectToolUsage,
} from '../../../domain/ports/admin-subject-tool-usage-reader.port'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import { readCreationHistoryDecisionRecords } from './creation-history-records'
import { readCreationHistoryKeys } from './creation-history-source'
import { readCreationSourceState } from './creation-source-control'
import type { Database } from './db'
import { creationSubjectBindingHashSql } from './learning-creation-context'
import { readLearningReportSubjects } from './learning-report-subjects'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  canonicalLearnerProfiles,
  creationSubjectBindings,
  creationSubjectGenerations,
  creations,
  learningCreations,
  lessonBlocks,
  pensaProjects,
  studioSubmissions,
} from './schema'

const latest = (left: string | null, right: Date | null) =>
  right && (!left || right.toISOString() > left) ? right.toISOString() : left
type Tool = 'pinta' | 'studio' | 'molda'
type Counts = Record<
  Tool,
  { creations: number; deliveries: number; lastActivityAt: string | null; pending: boolean }
>
const tools = ['pinta', 'studio', 'molda'] as const
const isUsageTool = (tool: string): tool is Tool => tools.some((value) => value === tool)
const b = alias(creationSubjectBindings, 'usage_binding')

/** Explicit subject snapshot. No financial family lookup and no reading prepared stores as an activation. */
export class DrizzleAdminSubjectToolUsageReader implements AdminSubjectToolUsageReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  async read(frame: AdminLearningInspectionFrame): Promise<LocalSubjectToolUsage> {
    const current = captureTeamToolUsageInspection(frame, this.clock)
    const result = await withPrivateLearningStorage(() =>
      this.db.transaction(
        async (tx) => {
          const budget = async () => {
            const remaining = Math.max(1, Math.floor(current.deadline - current.assertCurrent()))
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            current.assertCurrent()
          }
          await budget()
          await assertAdultNamespaceOpen(tx, frame.request.actor.userId)
          const identity = current.identity,
            owner = learningSubjectCoordinates(identity)
          if (identity.kind === 'adult_account')
            await assertAdultNamespaceOpen(tx, identity.accountId)
          else {
            await budget()
            const [profile] = await tx
              .select()
              .from(canonicalLearnerProfiles)
              .where(eq(canonicalLearnerProfiles.profileId, identity.profileId))
            if (
              !profile ||
              profile.deletedAt ||
              profile.creatorAccountSnapshotId !== owner.accountId
            )
              throw new LearningSubjectClassificationRequiredError()
          }
          const counts: Counts = {
            pinta: { creations: 0, deliveries: 0, lastActivityAt: null, pending: false },
            studio: { creations: 0, deliveries: 0, lastActivityAt: null, pending: false },
            molda: { creations: 0, deliveries: 0, lastActivityAt: null, pending: false },
          }
          const administrativeRead = { beforeSql: async () => budget() }
          const source = await readCreationSourceState(tx, administrativeRead, 'snapshot')
          if (source.mode === 'canonical') {
            await budget()
            const [generation] = await tx
              .select({
                createdAt: sql<string>`to_char(${creationSubjectGenerations.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
                creator: creationSubjectGenerations.creatorAccountSnapshotId,
              })
              .from(creationSubjectGenerations)
              .where(
                and(
                  eq(creationSubjectGenerations.subjectKind, identity.kind),
                  eq(creationSubjectGenerations.subjectId, owner.userId),
                ),
              )
            if (
              !generation ||
              generation.creator !== owner.accountId ||
              generation.createdAt !== current.generationCreatedAt
            )
              throw new LearningSubjectClassificationRequiredError()
            await budget()
            const rows = await tx
              .select()
              .from(learningCreations)
              .where(
                and(
                  eq(learningCreations.subjectKind, identity.kind),
                  eq(learningCreations.userId, owner.userId),
                ),
              )
            for (const row of rows) {
              if (!isUsageTool(row.tool)) continue
              if (row.accountId !== owner.accountId)
                throw new LearningSubjectClassificationRequiredError()
              if (!row.deletedAt && row.storageRef && !isPintaPaletteLibraryCreation(row)) {
                counts[row.tool].creations++
                counts[row.tool].lastActivityAt = latest(
                  counts[row.tool].lastActivityAt,
                  row.itemUpdatedAt,
                )
              }
            }
          } else {
            await budget()
            const prepared = await tx
              .select({
                tool: learningCreations.tool,
                itemId: learningCreations.itemId,
                kind: learningCreations.kind,
                deletedAt: learningCreations.deletedAt,
                storageRef: learningCreations.storageRef,
              })
              .from(learningCreations)
              .where(
                and(
                  eq(learningCreations.subjectKind, identity.kind),
                  eq(learningCreations.userId, owner.userId),
                  // Virada, lote V4: a cópia importada no escuro não marca o canônico preparado.
                  // Lote M: a cópia da junção do perfil da escola é escrita nativa de F.
                  inArray(learningCreations.provenance, ['native_intent', 'profile_merge']),
                ),
              )
            for (const row of prepared)
              if (
                isUsageTool(row.tool) &&
                !row.deletedAt &&
                row.storageRef &&
                !isPintaPaletteLibraryCreation(row)
              )
                counts[row.tool].pending = true
            await budget()
            const candidates = await tx
              .select({
                creation: creations,
                binding: b,
                validBinding: sql<boolean>`${b.bindingHash}=${creationSubjectBindingHashSql(sql.raw('usage_binding'))}`,
              })
              .from(creations)
              .leftJoin(
                b,
                and(
                  eq(b.userId, creations.userId),
                  eq(b.physicalAudience, creations.audience),
                  eq(b.scope, 'item'),
                  eq(b.tool, creations.tool),
                  eq(b.scopeRef, creations.itemId),
                ),
              )
              .where(eq(creations.userId, owner.userId))
            const rows = candidates.filter(
              ({ creation }) =>
                isUsageTool(creation.tool) &&
                !creation.deletedAt &&
                creation.storageRef &&
                !isPintaPaletteLibraryCreation(creation),
            )
            const decisionIds = [
              ...new Set(
                rows.flatMap((row) => (row.binding?.decisionId ? [row.binding.decisionId] : [])),
              ),
            ]
            const decisions = new Map<
              string,
              Awaited<ReturnType<typeof readCreationHistoryDecisionRecords>>[number]
            >()
            for (let offset = 0; offset < decisionIds.length; offset += 200) {
              for (const decision of await readCreationHistoryDecisionRecords(
                tx,
                administrativeRead,
                decisionIds.slice(offset, offset + 200),
              ))
                decisions.set(decision.view.id, decision)
            }
            const keys = rows.map(({ creation }) =>
              CreationHistoryKeySchema.parse({
                userId: creation.userId,
                physicalAudience: creation.audience,
                scope: 'item',
                tool: creation.tool,
                scopeRef: creation.itemId,
              }),
            )
            const summaries = new Map<
              string,
              Awaited<ReturnType<typeof readCreationHistoryKeys>>[number]
            >()
            // O histórico é capturado em UTC. O JSON de uma linha inclui datas com fuso,
            // então a conferência deve usar o mesmo fuso só nesta transação de leitura.
            if (keys.length) await tx.execute(sql`set local time zone 'UTC'`)
            for (let offset = 0; offset < keys.length; offset += 200) {
              await budget()
              for (const summary of await readCreationHistoryKeys(
                tx,
                keys.slice(offset, offset + 200),
              ))
                summaries.set(creationHistoryKeyText(summary.key), summary)
            }
            for (const { creation: row, binding, validBinding } of rows) {
              if (!isUsageTool(row.tool)) continue
              const target = counts[row.tool]
              if (!binding || validBinding !== true) {
                target.pending = true
                continue
              }
              if (binding.subjectKind !== identity.kind) continue
              const key = CreationHistoryKeySchema.parse({
                userId: row.userId,
                physicalAudience: row.audience,
                scope: 'item',
                tool: row.tool,
                scopeRef: row.itemId,
              })
              const summary = summaries.get(creationHistoryKeyText(key))
              if (
                binding.creatorAccountSnapshotId !== owner.accountId ||
                row.accountId !== owner.accountId ||
                !summary ||
                summary.originCount !== 1 ||
                summary.origins[0] !== owner.accountId
              ) {
                target.pending = true
                continue
              }
              if (binding.source === 'reviewed_history') {
                const record = binding.decisionId ? decisions.get(binding.decisionId) : undefined
                if (
                  record?.view.state !== 'assigned' ||
                  canonicalJson(record.view.subject) !== canonicalJson(identity) ||
                  record.view.sourceHash !== binding.sourceHash ||
                  summary.sourceHash !== binding.sourceHash
                ) {
                  target.pending = true
                  continue
                }
              }
              if (!row.deletedAt && row.storageRef && !isPintaPaletteLibraryCreation(row)) {
                target.creations++
                target.lastActivityAt = latest(target.lastActivityAt, row.itemUpdatedAt)
              }
            }
          }
          await budget()
          const [pensa] = await tx
            .select({ id: pensaProjects.id })
            .from(pensaProjects)
            .where(eq(pensaProjects.userId, owner.userId))
            .limit(1)
          try {
            await budget()
            const lessonIds = await readLearningReportSubjects(tx, identity)
            if (lessonIds.length) {
              await budget()
              const submissions = await tx
                .select({ blockKind: lessonBlocks.kind, at: studioSubmissions.submittedAt })
                .from(studioSubmissions)
                .leftJoin(lessonBlocks, eq(lessonBlocks.id, studioSubmissions.blockId))
                .where(
                  and(
                    eq(studioSubmissions.subjectKind, owner.subjectKind),
                    eq(studioSubmissions.userId, owner.userId),
                    inArray(studioSubmissions.lessonId, lessonIds),
                  ),
                )
              for (const row of submissions) {
                // O quadro manual da aula não é um projeto do planejador com IA.
                if (row.blockKind === 'pensa') continue
                if (
                  row.blockKind !== 'pinta' &&
                  row.blockKind !== 'studio' &&
                  row.blockKind !== 'molda'
                ) {
                  for (const tool of tools) counts[tool].pending = true
                } else {
                  counts[row.blockKind].deliveries++
                  counts[row.blockKind].lastActivityAt = latest(
                    counts[row.blockKind].lastActivityAt,
                    row.at,
                  )
                }
              }
            }
          } catch (error) {
            if (!(error instanceof LearningSubjectClassificationRequiredError)) throw error
            for (const tool of tools) counts[tool].pending = true
          }
          current.assertCurrent()
          const view: LocalSubjectToolUsage = {
            pensa: pensa ? null : { projects: 0, projectsCompleted: 0, lastActivityAt: null },
            pinta: counts.pinta.pending
              ? null
              : {
                  drawings: counts.pinta.creations,
                  deliveries: counts.pinta.deliveries,
                  lastActivityAt: counts.pinta.lastActivityAt,
                },
            estudio: counts.studio.pending
              ? null
              : {
                  creations: counts.studio.creations,
                  deliveries: counts.studio.deliveries,
                  lastActivityAt: counts.studio.lastActivityAt,
                },
            molda: counts.molda.pending
              ? null
              : {
                  creations: counts.molda.creations,
                  deliveries: counts.molda.deliveries,
                  lastActivityAt: counts.molda.lastActivityAt,
                },
            states: {
              pensa: pensa ? 'classification_pending' : 'known',
              pinta: counts.pinta.pending ? 'classification_pending' : 'known',
              estudio: counts.studio.pending ? 'classification_pending' : 'known',
              molda: counts.molda.pending ? 'classification_pending' : 'known',
            },
          }
          return view
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
    current.assertCurrent()
    return result
  }
}
