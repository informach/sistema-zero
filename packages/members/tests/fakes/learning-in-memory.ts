import { randomUUID } from 'node:crypto'
import type {
  LearningAttemptView,
  LearningBlockProgress,
  LearningTopicSummary,
  LessonSection,
  SectionProgressRecord,
} from '@sistemazero/core/learning'
import { mergeVideoWatchAnswers } from '@sistemazero/core/learning'
import type { CourseAudience } from '../../src/domain/course/course'
import { confirmedFamilyInterests } from '../../src/domain/learning/family-interest-map'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
import {
  type LearningOwner,
  type LearningRepository,
  type LessonStructure,
  type SaveLearningProgress,
  type SkillFacts,
  verificationResults,
} from '../../src/domain/ports/learning-repository.port'

const key = (owner: LearningOwner, id: string) => `${owner.accountId}:${owner.userId}:${id}`
export class InMemoryLearningRepository implements LearningRepository {
  readonly evidence = new Map<string, import('@sistemazero/core/learning').LessonEvidence[]>()
  async listEvidence(owner: LearningOwner, lessonId: string, beforeId?: string) {
    const rows = structuredClone(this.evidence.get(key(owner, lessonId)) ?? []).sort(
      (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id),
    )
    const start = beforeId ? rows.findIndex((row) => row.id === beforeId) + 1 : 0
    if (beforeId && !start) return []
    return rows.slice(start, start + 101)
  }
  async getEvidence(owner: LearningOwner, lessonId: string, id: string) {
    return structuredClone(
      this.evidence.get(key(owner, lessonId))?.find((e) => e.id === id) ?? null,
    )
  }
  readonly sectionProgress = new Map<string, SectionProgressRecord[]>()
  async getSectionProgress(owner: LearningOwner, lessonId: string) {
    return structuredClone(this.sectionProgress.get(key(owner, lessonId)) ?? [])
  }
  async saveSectionProgress(
    owner: LearningOwner,
    lessonId: string,
    revision: string,
    records: SectionProgressRecord[],
    _blockRevisions?: { id: string; revision: string }[],
    evidence?: import('@sistemazero/core/learning').LessonEvidence,
  ) {
    const structure = this.structures.get(lessonId)
    if (
      structure?.revision !== revision ||
      records.some((r) => !structure.sections.some((s) => s.id === r.sectionId))
    )
      throw new LearningConflictError()
    const all = await this.getSectionProgress(owner, lessonId)
    if (evidence)
      this.evidence.set(key(owner, lessonId), [
        ...(this.evidence.get(key(owner, lessonId)) ?? []),
        structuredClone(evidence),
      ])
    for (const r of records) {
      const old = all.find((p) => p.sectionId === r.sectionId)
      if (old?.completedAt) {
        // Espelho do Drizzle: a parte fechada só aceita a memória da lista, na mesma revisão.
        if (r.objectiveResults !== undefined && old.revision === r.revision)
          old.objectiveResults = r.objectiveResults
        continue
      }
      const sameRevision = old?.revision === r.revision
      const next = {
        ...r,
        projectPassed: r.projectPassed || (sameRevision && Boolean(old?.projectPassed)),
        objectiveResults:
          r.objectiveResults !== undefined
            ? r.objectiveResults
            : sameRevision
              ? (old?.objectiveResults ?? null)
              : null,
      }
      if (old) Object.assign(old, next)
      else all.push(next)
    }
    this.sectionProgress.set(key(owner, lessonId), all)
  }
  /** Títulos das aulas para o Mapa de habilidades (sem título, o id). */
  readonly lessonTitles = new Map<string, string>()
  async skillFacts(
    accountId: string,
    userId: string,
    _audience: CourseAudience,
    since: Date,
    until: Date,
  ) {
    const prefix = `${accountId}:${userId}:`
    const within = (at: Date) => at >= since && at <= until
    const completions: SkillFacts['completions'] = []
    for (const [k, rows] of this.sectionProgress) {
      if (!k.startsWith(prefix)) continue
      const lessonId = k.slice(prefix.length)
      for (const row of rows) {
        const at = row.completedAt ? new Date(row.completedAt) : null
        if (at && within(at))
          completions.push({ lessonId, sectionId: row.sectionId, completedAt: at })
      }
    }
    const verifications: SkillFacts['verifications'] = []
    for (const [k, rows] of this.evidence) {
      if (!k.startsWith(prefix)) continue
      const lessonId = k.slice(prefix.length)
      for (const row of rows) {
        const at = new Date(row.createdAt)
        if (row.kind !== 'section_project' || !row.sectionId || !within(at)) continue
        verifications.push({
          lessonId,
          sectionId: row.sectionId,
          createdAt: at,
          results: verificationResults(
            (row as { payload?: { results?: unknown } }).payload?.results,
          ),
        })
      }
    }
    verifications.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    const passedBefore: SkillFacts['passedBefore'] = []
    for (const [k, rows] of this.evidence) {
      if (!k.startsWith(prefix)) continue
      const lessonId = k.slice(prefix.length)
      for (const row of rows) {
        if (row.kind !== 'section_project' || !row.sectionId || new Date(row.createdAt) >= since)
          continue
        for (const result of verificationResults(
          (row as { payload?: { results?: unknown } }).payload?.results,
        ))
          if (result.passed)
            passedBefore.push({ lessonId, sectionId: row.sectionId, checkId: result.checkId })
      }
    }
    const ids = [...new Set([...completions, ...verifications].map((row) => row.lessonId))]
    return {
      lessons: ids.flatMap((lessonId) => {
        const structure = this.structures.get(lessonId)
        return structure
          ? [
              {
                lessonId,
                lessonTitle: this.lessonTitles.get(lessonId) ?? lessonId,
                sections: structuredClone(structure.sections),
              },
            ]
          : []
      }),
      completions,
      verifications,
      passedBefore,
    }
  }
  readonly weeklyTopicRows: Array<
    LearningOwner & {
      audience: CourseAudience
      updatedAt: Date
      summary: LearningTopicSummary
    }
  > = []
  readonly structures = new Map<string, LessonStructure>()
  readonly navigation = new Map<string, string>()
  readonly progresses = new Map<string, LearningBlockProgress & { lessonId: string }>()
  readonly attempts = new Map<
    string,
    LearningAttemptView & { lessonId: string; ownerKey: string }
  >()
  async getStructure(lessonId: string) {
    return this.structures.get(lessonId) ?? null
  }
  async saveStructure(lessonId: string, revision: string | null, sections: LessonSection[]) {
    const current = this.structures.get(lessonId)
    if ((current?.revision ?? null) !== revision) return null
    const value = { revision: randomUUID(), sections: structuredClone(sections) }
    this.structures.set(lessonId, value)
    return value
  }
  async getProgress(owner: LearningOwner, lessonId: string) {
    return {
      sectionId: this.navigation.get(key(owner, lessonId)) ?? null,
      blocks: [...this.progresses.entries()]
        .filter(([k, p]) => k.startsWith(key(owner, '')) && p.lessonId === lessonId)
        .map(([, p]) => p),
    }
  }
  readonly familyMapSources = new Map<
    string,
    { lessonId: string; blockId: string; revision: string }
  >()
  async getFamilyInterests(owner: LearningOwner, courseId: string) {
    if (owner.subjectKind !== 'adult_account' || owner.userId !== owner.accountId) return
    const source = this.familyMapSources.get(courseId)
    if (!source) return
    const block = this.progresses.get(key(owner, source.blockId))
    if (block?.lessonId === source.lessonId && block.revision === source.revision)
      return confirmedFamilyInterests(block.answers)
  }
  async listConhecaTemasFeitos(owner: LearningOwner) {
    const temas = [...this.progresses.entries()]
      .filter(([k]) => k.startsWith(key(owner, '')))
      .map(([, p]) => p.answers.conheca)
    return [...new Set(temas.filter((t): t is string => typeof t === 'string'))]
  }
  async saveNavigation(
    owner: LearningOwner,
    lessonId: string,
    sectionId: string,
    options?: { opening?: boolean },
  ) {
    const existing = this.navigation.get(key(owner, lessonId))
    if (options?.opening && this.structures.get(lessonId)?.sections.some((s) => s.id === existing))
      return
    this.navigation.set(key(owner, lessonId), sectionId)
  }
  async saveProgress(input: SaveLearningProgress) {
    const old = this.progresses.get(key(input, input.progress.blockId))
    const same = old?.revision === input.progress.revision
    if (
      input.expectedExperienceSequence !== undefined &&
      (same && typeof old.answers.sceneSequence === 'number' ? old.answers.sceneSequence : null) !==
        input.expectedExperienceSequence
    )
      throw new LearningConflictError()
    const value = {
      ...input.progress,
      answers: same
        ? mergeVideoWatchAnswers(old.answers, input.progress.answers)
        : input.progress.answers,
      lessonId: input.lessonId,
      attemptsCount: same ? old.attemptsCount : 0,
      result: same ? old.result : null,
    }
    this.progresses.set(key(input, input.progress.blockId), value)
    return value
  }
  async recordMaterialDownload(
    input: LearningOwner & {
      lessonId: string
      blockId: string
      revision: string
      itemId: string
      at: Date
    },
  ) {
    const previous = this.progresses.get(key(input, input.blockId))
    const same = previous?.revision === input.revision
    const answers = same ? previous.answers : {}
    const downloaded = Array.isArray(answers.downloadedMaterialItemIds)
      ? answers.downloadedMaterialItemIds.filter((id): id is string => typeof id === 'string')
      : []
    const value: LearningBlockProgress & { lessonId: string } = {
      blockId: input.blockId,
      lessonId: input.lessonId,
      revision: input.revision,
      positionSeconds: same ? previous.positionSeconds : null,
      answers: {
        ...answers,
        downloadedMaterialItemIds: [...new Set([...downloaded, input.itemId])],
      },
      hintsUsed: same ? previous.hintsUsed : 0,
      attemptsCount: same ? previous.attemptsCount : 0,
      result: same ? previous.result : null,
      updatedAt: input.at.toISOString(),
    }
    this.progresses.set(key(input, input.blockId), value)
    return value
  }
  async findAttempt(owner: LearningOwner, id: string) {
    const a = this.attempts.get(id)
    return a?.ownerKey === key(owner, '') ? a : null
  }
  async recordAttempt(owner: LearningOwner, lessonId: string, a: LearningAttemptView) {
    const existing = this.attempts.get(a.id)
    const old = this.progresses.get(key(owner, a.blockId))
    if (existing) {
      if (existing.ownerKey !== key(owner, '') || existing.blockId !== a.blockId || !old)
        throw new LearningConflictError()
      return old
    }
    this.attempts.set(a.id, { ...a, lessonId, ownerKey: key(owner, '') })
    const same = old?.revision === a.revision
    const value = {
      blockId: a.blockId,
      lessonId,
      revision: a.revision,
      // ⚠️ Espelha o `case when` do `recordAttempt` no Drizzle: a sessão da CENA não é
      // atropelada por uma tentativa que chegue depois. Este fake e aquele SQL carregavam a
      // MESMA chave morta (`experienceVersion === 3`) — como os dois erravam igual, eles
      // concordavam, e nenhum teste de integração via a proteção desligada. Quem pega isto é
      // `tests/db/learning-migrations.test.ts`, que roda contra Postgres de verdade.
      answers: same && typeof old.answers.sceneSequence === 'number' ? old.answers : a.answers,
      hintsUsed: a.hintsUsed,
      positionSeconds: null,
      attemptsCount: (same ? old.attemptsCount : 0) + 1,
      result: same && old.result?.passed ? old.result : a.result,
      updatedAt: a.createdAt,
    }
    this.progresses.set(key(owner, a.blockId), value)
    return value
  }
  async listAttempts(owner: LearningOwner, lessonId: string) {
    return [...this.attempts.values()].filter(
      (a) => a.ownerKey === key(owner, '') && a.lessonId === lessonId,
    )
  }
  async listActiveAccounts(audience: CourseAudience, since: Date, until: Date) {
    return [
      ...new Set(
        this.weeklyTopicRows
          .filter((r) => r.audience === audience && r.updatedAt >= since && r.updatedAt <= until)
          .flatMap((r) => (r.accountId === null ? [] : [r.accountId])),
      ),
    ]
  }
  async listProfileIdsByAccount(accountId: string, audience: CourseAudience) {
    return [
      ...new Set(
        this.weeklyTopicRows
          .filter((r) => r.accountId === accountId && r.audience === audience)
          .map((r) => r.userId),
      ),
    ]
  }
  async weeklyTopics(
    accountId: string,
    userId: string,
    audience: CourseAudience,
    since: Date,
    until: Date,
  ) {
    return this.weeklyTopicRows
      .filter(
        (r) =>
          r.accountId === accountId &&
          r.userId === userId &&
          r.audience === audience &&
          r.updatedAt >= since &&
          r.updatedAt <= until,
      )
      .map((r) => r.summary)
  }
}
