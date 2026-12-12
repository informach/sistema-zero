import type { AgeBand } from '@sistemazero/core/age-bands'
import type { StudioBandGrant, StudioBlockGrant } from '../ports/studio-unlock-repository.port'

export type StudioBandPack = Readonly<{ band: AgeBand; version: number; blocks: readonly string[] }>

/** Additive, deterministic reconciliation. Calling it never persists or authorizes anything. */
export function studioCourseUnlockPlan(
  live: readonly StudioBlockGrant[],
  frozen: readonly StudioBlockGrant[],
) {
  const frozenByCourse = new Map(frozen.map((grant) => [grant.courseId, grant.blocks])),
    merged = new Map(frozenByCourse),
    grants: StudioBlockGrant[] = []
  for (const { courseId, blocks } of live) {
    const before = frozenByCourse.get(courseId) ?? [],
      union = [...new Set([...before, ...blocks])]
    merged.set(courseId, union)
    if (union.length > before.length) grants.push({ courseId, blocks: union })
  }
  return { blocks: [...new Set([...merged.values()].flat())], grants }
}

/** The published personal-band pack adds to the permanent floor, never replacing it. */
export function studioBandUnlockPlan(
  pack: StudioBandPack | null,
  frozen: readonly StudioBandGrant[],
) {
  const previous = pack
    ? frozen.find((grant) => grant.band === pack.band && grant.version === pack.version)
    : null
  const grants: StudioBandGrant[] = pack?.blocks.some((block) => !previous?.blocks.includes(block))
    ? [{ band: pack.band, version: pack.version, blocks: [...pack.blocks] }]
    : []
  return {
    blocks: [...new Set([...frozen.flatMap((grant) => grant.blocks), ...(pack?.blocks ?? [])])],
    grants,
  }
}
