import { PEDAGOGICAL_CREATOR_PRESENTATION_VERSION } from '@sistemazero/core/creator-tools'
import {
  eventBands,
  PEDAGOGICAL_CONTENT_CRITERIA_VERSION,
  type PedagogicalVerifiedContent,
  pedagogicalCreationEventKey,
} from '@sistemazero/core/pedagogical-events'
import { PEDAGOGICAL_GUIDE_EDITION } from '@sistemazero/core/pedagogical-guide'
import { sha256Hex } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, desc, eq, getTableColumns, inArray, lte, sql } from 'drizzle-orm'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import type { Database } from './db'
import { ageBandToolPolicy, learnerBandSnapshots, pedagogicalCreationEvents } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
export interface PedagogicalCreationEventInput {
  tool: 'pensa' | 'molda' | 'studio' | 'pinta'
  itemId: string
  revision: number
  at: Date
  documentVersion: number
  source: 'native_commit' | 'pensa_board'
  content?: PedagogicalVerifiedContent
  firstProjectSave: boolean | null
}
/** Called only in the qualified canonical transaction, atomically with content publication. */
export function recordPedagogicalCreationEvent(
  tx: Tx,
  context: LearningCreationContext,
  input: PedagogicalCreationEventInput,
  budget: () => Promise<void>,
) {
  return recordPedagogicalCreationEvents(tx, context, [input], budget)
}
/** One metadata/prior read per atomic Pinta unit, including operations with many related drawings. */
export async function recordPedagogicalCreationEvents(
  tx: Tx,
  context: LearningCreationContext,
  inputs: readonly PedagogicalCreationEventInput[],
  budget: () => Promise<void>,
) {
  if (!inputs.length) return
  const input = inputs[0]!
  if (inputs.length > 2000 || inputs.some((i) => i.at.getTime() !== input.at.getTime()))
    throw new Error('Invalid pedagogical event batch')
  context.assertCurrent()
  const identity = context.identity,
    subjectId = identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
    generation = context.authCreatedAtUTC6
  await budget()
  const [snapshot] =
    identity.kind === 'adult_account'
      ? []
      : await tx
          .select({
            ...getTableColumns(learnerBandSnapshots),
            updatedAtUTC6: sql<string>`to_char(${learnerBandSnapshots.updatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
          })
          .from(learnerBandSnapshots)
          .where(
            and(
              eq(learnerBandSnapshots.profileId, subjectId),
              sql`${learnerBandSnapshots.updatedAt} >= ${generation}::timestamptz`,
              lte(learnerBandSnapshots.updatedAt, input.at),
            ),
          )
  // Compare in PostgreSQL: Date truncates microseconds and can admit a future snapshot.
  const qualifiedSnapshot = snapshot
  const bands = eventBands(
    qualifiedSnapshot,
    saoPauloDayKey(input.at),
    identity.kind === 'adult_account',
  )
  await budget()
  const [policy] = bands.effectiveBand
    ? await tx
        .select({
          revision: sql<string>`to_char(${ageBandToolPolicy.updatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        })
        .from(ageBandToolPolicy)
        .where(
          eq(
            ageBandToolPolicy.band,
            bands.effectiveBand as import('@sistemazero/core/age-bands').AgeBand,
          ),
        )
    : []
  await budget()
  const priors = await tx
    .selectDistinctOn([pedagogicalCreationEvents.tool, pedagogicalCreationEvents.itemId], {
      tool: pedagogicalCreationEvents.tool,
      itemId: pedagogicalCreationEvents.itemId,
      semantic: pedagogicalCreationEvents.semanticSha256,
    })
    .from(pedagogicalCreationEvents)
    .where(
      and(
        eq(pedagogicalCreationEvents.subjectKind, identity.kind),
        eq(pedagogicalCreationEvents.subjectId, subjectId),
        eq(pedagogicalCreationEvents.subjectGeneration, generation),
        inArray(pedagogicalCreationEvents.tool, [...new Set(inputs.map((i) => i.tool))]),
        inArray(
          pedagogicalCreationEvents.itemId,
          inputs.map((i) => i.itemId),
        ),
      ),
    )
    .orderBy(
      pedagogicalCreationEvents.tool,
      pedagogicalCreationEvents.itemId,
      desc(pedagogicalCreationEvents.revision),
    )
  const byProject = new Map(priors.map((p) => [`${p.tool}:${p.itemId}`, p]))
  const revision = process.env.RAILWAY_GIT_COMMIT_SHA ?? process.env.GIT_COMMIT_SHA
  const serverRevision = revision && /^[a-f0-9]{40,64}$/.test(revision) ? revision : null
  await budget()
  await tx
    .insert(pedagogicalCreationEvents)
    .values(
      inputs.map((input) => {
        const prior = byProject.get(`${input.tool}:${input.itemId}`),
          semantic = input.content?.semanticSha256 ?? null
        return {
          eventKey: pedagogicalCreationEventKey({
            subjectKind: identity.kind,
            subjectId,
            generation,
            tool: input.tool,
            itemId: input.itemId,
            revision: input.revision,
          }),
          subjectKind: identity.kind,
          subjectId,
          subjectGeneration: generation,
          creatorAccountSnapshotId:
            identity.kind === 'adult_account'
              ? identity.accountId
              : identity.creatorAccountSnapshotId,
          tool: input.tool,
          itemId: input.tool === 'pensa' ? input.itemId.toLowerCase() : input.itemId,
          revision: input.revision,
          occurredAt: input.at,
          source: input.source,
          sessionKey: sha256Hex(`pedagogical-session-v1:${context.authenticatedSessionId}`),
          effectiveBand: bands.effectiveBand as
            | import('@sistemazero/core/age-bands').AgeBand
            | null,
          chronologicalBand: bands.chronologicalBand as
            | import('@sistemazero/core/age-bands').AgeBand
            | null,
          bandSnapshotAt:
            qualifiedSnapshot?.computedOn === saoPauloDayKey(input.at)
              ? sql`${qualifiedSnapshot.updatedAtUTC6}::timestamptz`
              : null,
          guideEdition: PEDAGOGICAL_GUIDE_EDITION,
          presentationVersion: PEDAGOGICAL_CREATOR_PRESENTATION_VERSION,
          documentVersion: input.documentVersion,
          policyRevision: policy?.revision ?? null,
          documentSha256: input.content?.jsonSha256 ?? null,
          extensionVersions: input.content?.extensionVersions ?? null,
          semanticSha256: semantic,
          hasContent: input.content?.hasContent ?? null,
          contentChanged:
            semantic === null
              ? null
              : prior
                ? prior.semantic === null
                  ? null
                  : prior.semantic !== semantic
                : true,
          firstProjectSave: input.firstProjectSave,
          serverRevision,
          criteriaVersion: PEDAGOGICAL_CONTENT_CRITERIA_VERSION,
        }
      }),
    )
    .onConflictDoNothing()
  context.assertCurrent()
}
