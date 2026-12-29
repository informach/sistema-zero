/** Contrato editorial privado. O catálogo e seus gabaritos não são exportados pelo barrel público. */
import { createHash } from 'node:crypto'
import { z } from 'zod'
import { lessonSchema } from './source/types'

export const MISSAO_SABER_SOURCE = {
  repository: 'informach/informach-apps',
  commit: 'e26917c48774e10cd3587b060056de831790f597',
  path: 'apps/missao-saber/src/features/content',
  capturedOn: '2026-12-08',
} as const
export const MISSAO_SABER_NAMESPACE = 'informach.missao-saber.acervo'
export const MISSAO_SABER_ADAPTATION_VERSION = 1
const text = z.string().min(1)
const strings = z.array(text)
const grades = z.array(z.number().int().min(2).max(12)).min(1)

export const MissaoSaberDeepChallengeSchema = z.strictObject({
  skillId: text,
  title: text,
  prompt: text,
  lab: z.enum(['bars', 'grid', 'groups']).nullable(),
  steps: z.tuple([text, text, text]),
  rubric: z.tuple([text, text, text, text]),
})
export const MissaoSaberSkillSchema = z.strictObject({
  id: text,
  name: text,
  missionIds: strings,
  grades,
  trackIds: strings,
  homeSupport: z.tuple([text, text]),
  deepChallenge: MissaoSaberDeepChallengeSchema,
})
export type MissaoSaberSkill = z.infer<typeof MissaoSaberSkillSchema>
export const MissaoSaberCourseSchema = z.strictObject({
  id: text,
  title: text,
  label: text,
  olympiad: z.enum(['olitef', 'canguru', 'obmep', 'mirim']),
  level: text,
  grades,
  bankSeed: z.number().int(),
  description: text,
  skills: strings,
  path: strings,
})
export type MissaoSaberCourse = z.infer<typeof MissaoSaberCourseSchema>
const sourceReview = z.strictObject({
  criteria: z.record(z.string(), strings),
  audit: z.strictObject({
    reviewed: z.number().int().nonnegative(),
    missing: strings,
    changed: strings,
    orphaned: strings,
  }),
  itemDigests: z.record(z.string(), z.string().regex(/^[a-f0-9]{64}$/)),
})
const metadataFields = {
  schemaVersion: z.literal(1),
  source: z.strictObject({
    repository: z.literal(MISSAO_SABER_SOURCE.repository),
    commit: z.literal(MISSAO_SABER_SOURCE.commit),
    path: z.literal(MISSAO_SABER_SOURCE.path),
    capturedOn: z.literal(MISSAO_SABER_SOURCE.capturedOn),
  }),
  skills: z.array(MissaoSaberSkillSchema),
  courses: z.array(MissaoSaberCourseSchema),
  sourceReview,
}
export const MissaoSaberSnapshotSchema = z.strictObject({
  ...metadataFields,
  lessons: z.array(lessonSchema),
  recoveryLessons: z.array(lessonSchema),
  assessmentBanks: z.array(lessonSchema),
})
export type MissaoSaberSnapshot = z.infer<typeof MissaoSaberSnapshotSchema>
export const MissaoSaberSnapshotMetadataSchema = z.strictObject({
  ...metadataFields,
  files: z.array(
    z.strictObject({
      path: z.string().regex(/^(teaching\/[a-z0-9-]+|assessment-banks)\.json$/),
      sha256: z.string().regex(/^[a-f0-9]{64}$/),
      kind: z.enum(['teaching', 'assessment']),
      unitCount: z.number().int().positive(),
      itemCount: z.number().int().positive(),
    }),
  ),
})
export type MissaoSaberSnapshotMetadata = z.infer<typeof MissaoSaberSnapshotMetadataSchema>

export function missaoSaberSha256(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

/** A ordem das propriedades da fonte faz parte do ledger antigo; valide sem reserializar pelo Zod. */
export function parseMissaoSaberSnapshot(input: unknown): MissaoSaberSnapshot {
  MissaoSaberSnapshotSchema.parse(input)
  return input as MissaoSaberSnapshot
}

export function auditMissaoSaberSnapshot(snapshot: MissaoSaberSnapshot) {
  const units = [...snapshot.lessons, ...snapshot.recoveryLessons, ...snapshot.assessmentBanks]
  const items = units.flatMap((unit) => unit.items)
  const duplicate = (values: readonly string[]) => [
    ...new Set(values.filter((value, index) => values.indexOf(value) !== index)),
  ]
  const unitsById = new Map(units.map((unit) => [unit.id, unit]))
  const knownSkills = new Set(snapshot.skills.map((skill) => skill.id))
  const itemIds = new Set(items.map((item) => item.id))
  const teachingFamilies = new Set(
    [...snapshot.lessons, ...snapshot.recoveryLessons].flatMap((unit) =>
      unit.items.map((item) => item.familyId),
    ),
  )
  const changed = items
    .filter(
      (item) =>
        snapshot.sourceReview.itemDigests[item.id] !== missaoSaberSha256(JSON.stringify(item)),
    )
    .map((item) => item.id)
  const errors = {
    duplicateUnits: duplicate(units.map((unit) => unit.id)),
    duplicateItems: duplicate(items.map((item) => item.id)),
    duplicateSkills: duplicate(snapshot.skills.map((skill) => skill.id)),
    duplicateTracks: duplicate(snapshot.courses.map((course) => course.id)),
    changedOrMissingSourceReviews: changed,
    orphanedSourceReviews: Object.keys(snapshot.sourceReview.itemDigests).filter(
      (id) => !itemIds.has(id),
    ),
    unknownItemSkills: items
      .filter((item) => !knownSkills.has(item.skillId))
      .map((item) => item.id),
    unknownPrerequisites: units.flatMap((unit) =>
      unit.prerequisites.filter((id) => !unitsById.has(id)).map((id) => `${unit.id}:${id}`),
    ),
    unknownTrackActivities: snapshot.courses.flatMap((course) =>
      course.path.filter((id) => !unitsById.has(id)).map((id) => `${course.id}:${id}`),
    ),
    reservedFamiliesInPractice: [
      ...new Set(
        snapshot.assessmentBanks.flatMap((unit) =>
          unit.items
            .filter((item) => teachingFamilies.has(item.familyId))
            .map((item) => item.familyId),
        ),
      ),
    ],
  }
  return {
    valid: Object.values(errors).every((values) => values.length === 0),
    errors,
    counts: {
      missions: snapshot.lessons.length,
      recovery: snapshot.recoveryLessons.length,
      assessmentBanks: snapshot.assessmentBanks.length,
      units: units.length,
      items: items.length,
      teachingItems: snapshot.lessons
        .concat(snapshot.recoveryLessons)
        .reduce((total, unit) => total + unit.items.length, 0),
      assessmentItems: snapshot.assessmentBanks.reduce(
        (total, unit) => total + unit.items.length,
        0,
      ),
      skills: snapshot.skills.length,
      tracks: snapshot.courses.length,
      deepChallenges: snapshot.skills.length,
      homeSupport: snapshot.skills.reduce((total, skill) => total + skill.homeSupport.length, 0),
      byFormat: Object.fromEntries(
        ['choice', 'numeric', 'ordering', 'justification'].map((kind) => [
          kind,
          items.filter((item) => item.type === kind).length,
        ]),
      ),
    },
  }
}
