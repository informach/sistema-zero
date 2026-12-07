import { randomUUID } from 'node:crypto'
import type {
  EditorialTrackInput,
  EditorialTrackPatch,
  EditorialTrackView,
  PublishedTrack,
} from '@sistemazero/core/editorial'
import { editorialTrackAudience } from '@sistemazero/core/editorial'
import type {
  EditorialTrackCourseRef,
  EditorialTrackRepository,
  EditorialTrackStartCounts,
} from '../../src/domain/ports/editorial-track-repository.port'

export interface FakeCourse {
  id: string
  title: string
  slug: string
  audience: 'kids' | 'adult'
  status: 'draft' | 'published' | 'archived'
  modality?: 'recorded' | 'live'
  learner?: 'child' | 'parents'
}

/** Trilhas em memória; `starts` diz quem começou cada curso (aluno → cursos). */
export class InMemoryEditorialTrackRepository implements EditorialTrackRepository {
  tracks: (Omit<EditorialTrackView, 'courses'> & { courseIds: string[] })[] = []
  courseList: FakeCourse[] = []
  starts = new Map<string, Set<string>>()

  private view(track: (typeof this.tracks)[number]): EditorialTrackView {
    const { courseIds, ...rest } = track
    return structuredClone({
      ...rest,
      courses: courseIds.flatMap((courseId, position) => {
        const course = this.courseList.find((candidate) => candidate.id === courseId)
        return course ? [{ courseId, title: course.title, status: course.status, position }] : []
      }),
    })
  }

  async list() {
    return this.tracks.map((track) => this.view(track))
  }

  async get(id: string) {
    const track = this.tracks.find((candidate) => candidate.id === id)
    return track ? this.view(track) : null
  }

  async courses(ids: readonly string[]): Promise<EditorialTrackCourseRef[]> {
    return this.courseList
      .filter((course) => ids.includes(course.id))
      .map(({ id, audience, modality, learner }) => ({
        id,
        audience,
        modality: modality ?? 'recorded',
        learner: learner ?? 'child',
      }))
  }

  async create(input: EditorialTrackInput, _createdBy: string, now: Date) {
    const track = {
      id: randomUUID(),
      name: input.name,
      objective: input.objective,
      audience: input.audience,
      featured: input.featured,
      sortOrder: this.tracks.filter((other) => other.audience === input.audience).length,
      archived: false,
      courseIds: [...input.courseIds],
      version: 1,
      updatedAt: now.toISOString(),
    }
    this.tracks.push(track)
    return this.view(track)
  }

  async update(id: string, patch: EditorialTrackPatch, now: Date) {
    const track = this.tracks.find((candidate) => candidate.id === id)
    if (!track || track.version !== patch.version) return null
    const { version: _version, courseIds, ...fields } = patch
    for (const [key, value] of Object.entries(fields))
      if (value !== undefined) (track as unknown as Record<string, unknown>)[key] = value
    if (courseIds) track.courseIds = [...courseIds]
    track.version += 1
    track.updatedAt = now.toISOString()
    return this.view(track)
  }

  async reorder(audience: 'kids' | 'adult', trackIds: readonly string[], now: Date) {
    const current = this.tracks.filter((track) => track.audience === audience)
    if (current.length !== trackIds.length || current.some((track) => !trackIds.includes(track.id)))
      return false
    for (const track of current) {
      track.sortOrder = trackIds.indexOf(track.id)
      track.version += 1
      track.updatedAt = now.toISOString()
    }
    return true
  }

  /** Trilhas da autoria por faixa (T6): a tela antiga não troca os itens delas. */
  managed = new Set<string>()
  async managedByBands(id: string): Promise<boolean> {
    return this.managed.has(id)
  }

  async startCounts(courseIds: readonly string[]): Promise<EditorialTrackStartCounts> {
    let started = 0
    let continued = 0
    for (const courses of this.starts.values()) {
      const inTrack = [...courses].filter((id) => courseIds.includes(id)).length
      if (inTrack >= 1) started += 1
      if (inTrack >= 2) continued += 1
    }
    return {
      started,
      continued,
      courses: courseIds.map((courseId) => ({
        courseId,
        started: [...this.starts.values()].filter((courses) => courses.has(courseId)).length,
      })),
    }
  }

  async published(audience: 'kids' | 'adult'): Promise<PublishedTrack[]> {
    return this.tracks
      .filter((track) => track.audience === audience && !track.archived)
      .map((track) => ({
        id: track.id,
        name: track.name,
        objective: track.objective,
        featured: track.featured,
        courses: track.courseIds.flatMap((courseId) => {
          const course = this.courseList.find(
            (candidate) =>
              candidate.id === courseId &&
              candidate.status === 'published' &&
              editorialTrackAudience(candidate) === audience &&
              (candidate.modality ?? 'recorded') === 'recorded',
          )
          return course
            ? [
                {
                  courseId,
                  slug: course.slug,
                  title: course.title,
                  subtitle: null,
                  coverImageUrl: null,
                },
              ]
            : []
        }),
      }))
      .filter((track) => track.courses.length > 0)
  }
}
