import { type AgeBand, AgeBandSchema, compareAgeBands } from '@sistemazero/core/age-bands'
import {
  type AgeBandSettingsOverride,
  AgeBandSettingsPatchSchema,
  type AgeBandSettingsView,
  ageBandSettingsView,
  ageBandSettingsViews,
  CourseBandMarkingsSchema,
  type CourseBandMarkingsView,
  effectiveCourseBncc,
  LearningAreaCreateSchema,
  LearningAreaPatchSchema,
  type LearningAreaView,
  learningAreaCoversBand,
  learningAreaSpanIssue,
} from '@sistemazero/core/band-authoring'
import type { z } from 'zod'
import {
  BandAuthoringError,
  type BandAuthoringRepository,
  bandAuthoringInvalid,
  bandAuthoringNotFound,
} from '../../domain/band-authoring/band-authoring'

/** Quem age (a sessão própria da equipe; ver `editorialActor`). */
export interface BandAuthoringActor {
  readonly userId: string
}

/**
 * As regras próprias (do core) já falam português; as de forma do zod viram o nome do campo, nunca a
 * mensagem padrão em inglês.
 */
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const parsed = schema.safeParse(input)
  if (parsed.success) return parsed.data
  const issue = parsed.error.issues[0]
  if (issue?.code === 'custom') throw bandAuthoringInvalid(issue.message)
  const field = issue?.path.join('.') ?? ''
  throw bandAuthoringInvalid(field ? `Confira o campo ${field}.` : 'Confira o pedido.')
}

const courseNotFound = () => bandAuthoringNotFound('Não encontramos este curso.')

/**
 * Trilhas por faixa (T5): a autoria das faixas (o que muda além das idades), das áreas e das
 * marcações de cada curso. As regras de forma moram no core; aqui ficam as que dependem do banco
 * (a área existe e cobre a faixa, o curso de apoio é de uma faixa anterior, curso para pais só na
 * área dos pais).
 */
export class BandAuthoringService {
  constructor(private readonly repository: BandAuthoringRepository) {}

  // ── Faixas ────────────────────────────────────────────────────────────────────────────────────

  async bands(): Promise<AgeBandSettingsView[]> {
    return ageBandSettingsViews(await this.repository.bandOverrides())
  }

  async updateBand(
    actor: BandAuthoringActor,
    rawBand: string,
    input: unknown,
  ): Promise<AgeBandSettingsView> {
    const band = parse(AgeBandSchema, rawBand)
    const patch = parse(AgeBandSettingsPatchSchema, input)
    if (patch.guideCourseId) {
      const guide = await this.repository.courseBrief(patch.guideCourseId)
      if (!guide) throw bandAuthoringInvalid('O guia da faixa precisa ser um curso que existe.')
    }
    const current = (await this.repository.bandOverrides()).get(band) ?? null
    const next: AgeBandSettingsOverride = {
      displayName: patch.displayName ?? current?.displayName ?? null,
      color: patch.color ?? current?.color ?? null,
      phrase: patch.phrase ?? current?.phrase ?? null,
      suggestedGrades: patch.suggestedGrades ?? current?.suggestedGrades ?? null,
      guideCourseId:
        patch.guideCourseId === undefined ? (current?.guideCourseId ?? null) : patch.guideCourseId,
    }
    await this.repository.saveBandOverride(band, next, actor.userId)
    return ageBandSettingsView(band, next)
  }

  // ── Áreas ─────────────────────────────────────────────────────────────────────────────────────

  areas(): Promise<LearningAreaView[]> {
    return this.repository.listAreas()
  }

  async createArea(actor: BandAuthoringActor, input: unknown): Promise<LearningAreaView> {
    const area = parse(LearningAreaCreateSchema, input)
    const existing = await this.repository.listAreas()
    const sortOrder = Math.min(999, Math.max(-10, ...existing.map((item) => item.sortOrder)) + 10)
    const record = { ...area, sortOrder, archived: false }
    if (!(await this.repository.createArea(record, actor.userId)))
      throw new BandAuthoringError('BAND_AUTHORING_CONFLICT', 'Já existe uma área com este código.')
    return record
  }

  async updateArea(
    actor: BandAuthoringActor,
    slug: string,
    input: unknown,
  ): Promise<LearningAreaView> {
    const patch = parse(LearningAreaPatchSchema, input)
    const current = await this.repository.findArea(slug)
    if (!current) throw bandAuthoringNotFound('Não encontramos esta área.')
    const next = {
      slug: current.slug,
      audience: current.audience,
      name: patch.name ?? current.name,
      fromBand: patch.fromBand ?? current.fromBand,
      toBand: patch.toBand ?? current.toBand,
      sortOrder: patch.sortOrder ?? current.sortOrder,
      archived: patch.archived ?? current.archived,
    }
    const issue = learningAreaSpanIssue(next)
    if (issue) throw bandAuthoringInvalid(issue)
    await this.repository.updateArea(next, actor.userId)
    return next
  }

  // ── Marcações do curso ────────────────────────────────────────────────────────────────────────

  async courseMarkings(courseId: string): Promise<CourseBandMarkingsView> {
    const stored = await this.repository.courseMarkings(courseId)
    if (!stored) throw courseNotFound()
    const support = stored.supportCourseId
      ? await this.repository.courseBrief(stored.supportCourseId)
      : null
    return {
      courseId: stored.course.id,
      ageBand: stored.course.ageBand,
      allAges: stored.allAges,
      primaryArea: stored.primaryArea,
      supportCourse: support
        ? { id: support.id, title: support.title, ageBand: support.ageBand }
        : null,
      bncc: effectiveCourseBncc(stored.courseCodes, stored.lessonRefs),
      socioSkills: stored.socioSkills,
    }
  }

  async updateCourseMarkings(courseId: string, input: unknown): Promise<CourseBandMarkingsView> {
    const markings = parse(CourseBandMarkingsSchema, input)
    const course = await this.repository.courseBrief(courseId)
    if (!course) throw courseNotFound()
    const parents = course.learner === 'parents'
    if (parents && markings.ageBand !== null && markings.ageBand !== 'realizador')
      throw bandAuthoringInvalid('Curso para pais fica na faixa Realizador.')
    if (markings.primaryArea) {
      const area = await this.repository.findArea(markings.primaryArea)
      if (!area || area.archived) throw bandAuthoringInvalid('Escolha uma área que está em uso.')
      if ((area.audience === 'parents') !== parents)
        throw bandAuthoringInvalid(
          parents
            ? 'Curso para pais fica numa área para pais.'
            : 'A área para pais é só dos cursos para pais.',
        )
      if (markings.ageBand && !learningAreaCoversBand(area, markings.ageBand))
        throw bandAuthoringInvalid('Esta área não tem trilha nesta faixa.')
    }
    if (markings.supportCourseId) {
      if (markings.supportCourseId === courseId)
        throw bandAuthoringInvalid('O curso de apoio é outro curso.')
      const support = await this.repository.courseBrief(markings.supportCourseId)
      if (!support) throw bandAuthoringInvalid('O curso de apoio precisa existir.')
      if (!markings.ageBand || !support.ageBand || !earlier(support.ageBand, markings.ageBand))
        throw bandAuthoringInvalid('O curso de apoio é de uma faixa anterior à deste curso.')
    }
    await this.repository.saveCourseMarkings(courseId, markings)
    return this.courseMarkings(courseId)
  }
}

function earlier(a: AgeBand, b: AgeBand): boolean {
  return compareAgeBands(a, b) < 0
}
