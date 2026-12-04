import {
  type EditorialTrackStats,
  type EditorialTrackView,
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

  /** Todo curso pedido existe e é do público da trilha (curso do Kids não entra na Família). */
  private async assertCourses(audience: 'kids' | 'adult', ids: readonly string[]): Promise<void> {
    if (ids.length === 0) return
    const found = await this.repository.courses(ids)
    if (found.length !== ids.length)
      throw new EditorialError(
        'EDITORIAL_INPUT_INVALID',
        'Um dos cursos da trilha não existe mais.',
      )
    if (found.some((course) => course.audience !== audience))
      throw new EditorialError(
        'EDITORIAL_INPUT_INVALID',
        'A trilha só leva cursos do mesmo público dela.',
      )
    if (found.some((course) => course.modality !== 'recorded' || course.learner !== 'child'))
      throw new EditorialError(
        'EDITORIAL_INPUT_INVALID',
        'A trilha só leva cursos gravados para quem estuda: oficina ao vivo e curso para pais ficam de fora.',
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
      started: trackCount(course.started),
    }))
    // Com o número de algum curso escondido, o total e "seguiram" somem junto: pela diferença
    // daria para achar o grupo pequeno.
    const hidden = perCourse.some((course) => course.started === null)
    return {
      trackId: id,
      started: hidden ? null : trackCount(counts.started),
      continued: hidden ? null : trackCount(counts.continued),
      courses: perCourse,
    }
  }

  async published(audience: 'kids' | 'adult'): Promise<{ tracks: PublishedTrack[] }> {
    return { tracks: await this.repository.published(audience) }
  }
}
