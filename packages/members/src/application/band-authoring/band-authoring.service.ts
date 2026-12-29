import { type AgeBand, AgeBandSchema, compareAgeBands } from '@sistemazero/core/age-bands'
import {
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
import { validateGuidePlanningReference } from '@sistemazero/core/pedagogical-guide/planning'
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
const conflict = (message: string) => new BandAuthoringError('BAND_AUTHORING_CONFLICT', message)
const plural = (count: number, one: string, many: string) => (count === 1 ? one : many)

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
    const band = AgeBandSchema.safeParse(rawBand)
    if (!band.success) throw bandAuthoringNotFound('Não encontramos esta faixa.')
    const patch = parse(AgeBandSettingsPatchSchema, input)
    if (patch.guideCourseId && !(await this.repository.courseBrief(patch.guideCourseId)))
      throw bandAuthoringInvalid('O guia da faixa precisa ser um curso que existe.')
    if ((await this.repository.patchBandOverride(band.data, patch, actor.userId)) !== 'ok')
      throw bandAuthoringInvalid('O guia da faixa precisa ser um curso que existe.')
    const override = (await this.repository.bandOverrides()).get(band.data) ?? null
    return ageBandSettingsView(band.data, override)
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
    const narrows =
      (next.archived && !current.archived) ||
      next.fromBand !== current.fromBand ||
      next.toBand !== current.toBand
    if (narrows) {
      const [outside, tracks] = await Promise.all([
        this.repository.coursesOutsideArea(current.slug, next),
        this.repository.tracksOutsideArea(current.slug, next),
      ])
      if (outside > 0)
        throw conflict(
          `${outside} ${plural(outside, 'curso tem', 'cursos têm')} esta área numa faixa que ela deixaria de cobrir. Mude a área desses cursos antes.`,
        )
      if (tracks > 0)
        throw conflict(
          `${tracks} ${plural(tracks, 'trilha está', 'trilhas estão')} nesta área numa faixa que ela deixaria de cobrir. Mude essas trilhas antes.`,
        )
    }
    await this.repository.updateArea(next, actor.userId)
    return next
  }

  // ── Marcações do curso ────────────────────────────────────────────────────────────────────────

  async courseMarkings(rawCourseId: string): Promise<CourseBandMarkingsView> {
    const courseId = rawCourseId.toLowerCase()
    const stored = await this.repository.courseMarkings(courseId)
    if (!stored) throw courseNotFound()
    const support = stored.supportCourseId
      ? await this.repository.courseBrief(stored.supportCourseId)
      : null
    return {
      courseId: stored.course.id,
      ...(stored.pedagogicalClassifications
        ? { pedagogicalClassifications: stored.pedagogicalClassifications }
        : {}),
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

  async updateCourseMarkings(rawCourseId: string, input: unknown): Promise<CourseBandMarkingsView> {
    const courseId = rawCourseId.toLowerCase()
    const markings = parse(CourseBandMarkingsSchema, input)
    const course = await this.repository.courseBrief(courseId)
    if (!course) throw courseNotFound()
    for (const classification of markings.pedagogicalClassifications ?? []) {
      if (!classification.guidePlanning) continue
      const issue = validateGuidePlanningReference(
        classification.guidePlanning,
        classification.ageBand,
      )
      if (issue) throw bandAuthoringInvalid(issue)
    }
    const parents = course.learner === 'parents'
    if (parents && markings.ageBand !== null && markings.ageBand !== 'realizador')
      throw bandAuthoringInvalid('Curso para pais fica na faixa Realizador.')
    if (parents && markings.allAges)
      throw bandAuthoringInvalid('Curso para pais não entra em "Para todas as idades".')
    if (markings.primaryArea) {
      const area = await this.repository.findArea(markings.primaryArea)
      // A área arquivada que o curso já tinha continua (a equipe pode mexer no resto do curso).
      const unchanged = markings.primaryArea === course.primaryArea
      if (!area || (area.archived && !unchanged))
        throw bandAuthoringInvalid('Escolha uma área que está em uso.')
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
      if (
        support.audience !== course.audience ||
        support.learner !== 'child' ||
        support.modality !== 'recorded'
      )
        throw bandAuthoringInvalid(
          'O curso de apoio é um curso gravado do mesmo aplicativo, feito para a criança.',
        )
      if (!markings.ageBand || !support.ageBand || !earlier(support.ageBand, markings.ageBand))
        throw bandAuthoringInvalid('O curso de apoio é de uma faixa anterior à deste curso.')
    }
    // As trilhas do Kids com faixa em que o curso está continuam aceitando o curso.
    if (!markings.allAges) {
      const trackBands = await this.repository.kidsTrackBandsOfCourse(courseId)
      const outside = trackBands.filter((band) => band !== markings.ageBand)
      if (outside.length > 0)
        throw conflict(
          `Este curso está numa trilha da faixa ${outside[0]}: tire-o de lá ou marque "para todas as idades" antes de mudar a faixa.`,
        )
    }
    // Quem usa este curso como apoio precisa continuar numa faixa depois da dele.
    const dependents = await this.repository.coursesSupportedBy(courseId)
    const broken = dependents.filter(
      (dependent) =>
        !markings.ageBand || !dependent.ageBand || !earlier(markings.ageBand, dependent.ageBand),
    )
    if (broken.length > 0)
      throw conflict(
        `${broken.length} ${plural(broken.length, 'curso usa', 'cursos usam')} este como apoio e ficaria${broken.length === 1 ? '' : 'm'} sem um apoio de faixa anterior. Troque o apoio deles antes.`,
      )
    if ((await this.repository.saveCourseMarkings(courseId, markings)) !== 'ok')
      throw bandAuthoringInvalid('O curso de apoio ou a área não existem mais. Abra de novo.')
    return this.courseMarkings(courseId)
  }
}

function earlier(a: AgeBand, b: AgeBand): boolean {
  return compareAgeBands(a, b) < 0
}
