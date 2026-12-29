import type {
  GuardianLessonInvestigation,
  LessonInvestigationRepository,
  RecentLessonInvestigation,
  StoredLessonInvestigation,
} from '../../src/domain/ports/lesson-learner-investigation-repository.port'

export interface InMemoryLessonInvestigationRow extends StoredLessonInvestigation {
  profileId: string
}

type Titles = (
  lessonId: string,
  sectionId: string | null,
) => {
  lessonTitle: string
  courseTitle: string
  courseSlug: string | null
  sectionTitle: string | null
} | null

/**
 * Espelho em memória de `lesson_learner_investigations`: o id da tela é a chave (o mesmo id de
 * outro perfil ou aula não é tocado, como o `setWhere` do SQL), a ordem é `updated_at desc, id desc`
 * e, depois de gravar, o perfil volta ao teto (os mais antigos saem).
 */
export class InMemoryLessonInvestigationRepository implements LessonInvestigationRepository {
  readonly rows: InMemoryLessonInvestigationRow[] = []
  constructor(private readonly titles: Titles = () => null) {}

  async listForLesson(profileId: string, lessonId: string) {
    return this.sorted()
      .filter((row) => row.profileId === profileId && row.lessonId === lessonId)
      .map(stored)
  }

  async upsert(
    profileId: string,
    lessonId: string,
    id: string,
    input: Parameters<LessonInvestigationRepository['upsert']>[3],
  ) {
    const fields = {
      sectionId: input.sectionId,
      caso: input.caso,
      esperava: input.esperava,
      hipotese: input.hipotese,
      rotulo: input.rotulo,
      mudanca: input.mudanca,
      resultado: input.resultado,
      estado: input.estado,
      spoken: input.spoken,
    }
    const found = this.rows.find((row) => row.id === id)
    let saved: InMemoryLessonInvestigationRow
    if (found) {
      if (found.profileId !== profileId || found.lessonId !== lessonId) return null
      Object.assign(found, fields, { updatedAt: input.now })
      saved = found
    } else {
      saved = {
        id,
        profileId,
        lessonId,
        ...fields,
        createdAt: input.createdAt,
        updatedAt: input.now,
      }
      this.rows.push(saved)
    }
    const excess = new Set(
      this.sorted()
        .filter((row) => row.profileId === profileId)
        .slice(input.maxPerProfile),
    )
    for (let index = this.rows.length - 1; index >= 0; index--)
      if (excess.has(this.rows[index] as InMemoryLessonInvestigationRow)) this.rows.splice(index, 1)
    return stored(saved)
  }

  async recentForProfile(profileId: string, limit: number): Promise<RecentLessonInvestigation[]> {
    return this.sorted()
      .filter((row) => row.profileId === profileId)
      .flatMap((row) => {
        const title = this.titles(row.lessonId, row.sectionId)
        return title
          ? [{ ...stored(row), lessonTitle: title.lessonTitle, courseSlug: title.courseSlug }]
          : []
      })
      .slice(0, limit)
  }

  async totals(profileId: string) {
    const own = this.rows.filter((row) => row.profileId === profileId)
    return {
      testes: own.length,
      confirmadas: own.filter((row) => row.estado === 'confirmada').length,
    }
  }

  async recentForGuardian(
    profileId: string,
    limit: number,
  ): Promise<GuardianLessonInvestigation[]> {
    return this.sorted()
      .filter((row) => row.profileId === profileId)
      .flatMap((row) => {
        const title = this.titles(row.lessonId, row.sectionId)
        return title
          ? [
              {
                ...stored(row),
                lessonTitle: title.lessonTitle,
                courseTitle: title.courseTitle,
                sectionTitle: title.sectionTitle,
              },
            ]
          : []
      })
      .slice(0, limit)
  }

  private sorted() {
    return [...this.rows].sort(
      (a, b) =>
        b.updatedAt.getTime() - a.updatedAt.getTime() || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0),
    )
  }
}

function stored(row: InMemoryLessonInvestigationRow): StoredLessonInvestigation {
  return {
    id: row.id,
    lessonId: row.lessonId,
    sectionId: row.sectionId,
    caso: row.caso,
    esperava: row.esperava,
    hipotese: row.hipotese,
    rotulo: row.rotulo,
    mudanca: row.mudanca,
    resultado: row.resultado,
    estado: row.estado,
    spoken: row.spoken,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}
