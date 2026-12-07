import {
  type EditorialTrackStats,
  type EditorialTrackView,
  editorialTrackAudience,
  editorialTrackInputSchema,
  editorialTrackOrderSchema,
  editorialTrackPatchSchema,
  type PublishedTrack,
  trackCount,
} from '@sistemazero/core/editorial'
import { ForbiddenError } from '@sistemazero/core/http'
import { TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import { EditorialError, editorialConflict } from '../../domain/editorial/editorial.errors'
import type { EditorialTrackRepository } from '../../domain/ports/editorial-track-repository.port'
import type { EditorialActor } from './editorial.service'

interface SafeParser<T> {
  safeParse(
    value: unknown,
  ): { success: true; data: T } | { success: false; error: { issues: { message: string }[] } }
}

function parse<T>(schema: SafeParser<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (result.success) return result.data
  throw new EditorialError(
    'EDITORIAL_INPUT_INVALID',
    result.error.issues[0]?.message ?? 'Confira os campos.',
  )
}

const trackNotFound = () =>
  new EditorialError('EDITORIAL_TRACK_NOT_FOUND', 'Não encontramos esta trilha.')

function subsetCount(value: number, total: number): number | null {
  const complement = total - value
  return complement < 0 || (complement > 0 && trackCount(complement) === null)
    ? null
    : trackCount(value)
}

function assertAdmin(actor: EditorialActor): void {
  if (!TEAM_ADMIN_ROLES.some((role) => role === actor.role))
    throw new ForbiddenError('Só a administração monta as trilhas que a família vê.')
}

/**
 * Trilhas editoriais (melhoria do admin, Lote 9): a lista ordenada de cursos que já existem, por
 * referência. A família vê só os cursos publicados; os números de quem começou têm piso de
 * privacidade.
 */
export class EditorialTrackService {
  constructor(
    private readonly repository: EditorialTrackRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async list(): Promise<{ tracks: EditorialTrackView[] }> {
    return { tracks: await this.repository.list() }
  }

  /** Usa o destinatário real: curso parental legado pertence à trilha adulta. */
  private async assertCourses(audience: 'kids' | 'adult', ids: readonly string[]): Promise<void> {
    if (ids.length === 0) return
    const found = await this.repository.courses(ids)
    if (found.length !== ids.length)
      throw new EditorialError(
        'EDITORIAL_INPUT_INVALID',
        'Um dos cursos da trilha não existe mais.',
      )
    if (found.some((course) => editorialTrackAudience(course) !== audience))
      throw new EditorialError(
        'EDITORIAL_INPUT_INVALID',
        'A trilha só leva cursos do mesmo público dela.',
      )
    if (found.some((course) => course.modality !== 'recorded'))
      throw new EditorialError(
        'EDITORIAL_INPUT_INVALID',
        'A trilha reúne cursos gravados; oficinas ao vivo são oferecidas separadamente.',
      )
  }

  async create(actor: EditorialActor, body: unknown): Promise<EditorialTrackView> {
    assertAdmin(actor)
    const input = parse(editorialTrackInputSchema, body)
    await this.assertCourses(input.audience, input.courseIds)
    return this.repository.create(input, actor.userId, this.clock())
  }

  async update(actor: EditorialActor, id: string, body: unknown): Promise<EditorialTrackView> {
    assertAdmin(actor)
    const patch = parse(editorialTrackPatchSchema, body)
    const track = await this.repository.get(id)
    if (!track) throw trackNotFound()
    if (patch.version !== track.version) throw editorialConflict()
    // A trilha da autoria por faixa só muda lá (as regras de lá valem para arquivar e destacar).
    if (await this.repository.managedByBands(id))
      throw new EditorialError(
        'EDITORIAL_INPUT_INVALID',
        'Esta trilha é editada em Faixas e trilhas.',
      )
    if (patch.courseIds) await this.assertCourses(track.audience, patch.courseIds)
    const updated = await this.repository.update(id, patch, this.clock())
    if (!updated) throw editorialConflict()
    return updated
  }

  async reorder(actor: EditorialActor, body: unknown): Promise<{ tracks: EditorialTrackView[] }> {
    assertAdmin(actor)
    const order = parse(editorialTrackOrderSchema, body)
    if (!(await this.repository.reorder(order.audience, order.trackIds, this.clock())))
      throw editorialConflict()
    return this.list()
  }

  async stats(id: string): Promise<EditorialTrackStats> {
    const track = await this.repository.get(id)
    if (!track) throw trackNotFound()
    const counts = await this.repository.startCounts(track.courses.map((course) => course.courseId))
    const perCourse = counts.courses.map((course) => ({
      courseId: course.courseId,
      started: subsetCount(course.started, counts.started),
    }))
    // Com o número de algum curso escondido, o total e "seguiram" somem junto: pela diferença
    // daria para achar o grupo pequeno.
    const hidden = perCourse.some((course) => course.started === null)
    return {
      trackId: id,
      started: hidden ? null : trackCount(counts.started),
      continued: hidden ? null : subsetCount(counts.continued, counts.started),
      courses: perCourse,
    }
  }

  async published(audience: 'kids' | 'adult'): Promise<{ tracks: PublishedTrack[] }> {
    return { tracks: await this.repository.published(audience) }
  }
}
