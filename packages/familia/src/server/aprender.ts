import 'server-only'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import type { CourseNextStepEntry } from '@sistemazero/core/learning-identity'
import { studyCourseOf, studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import {
  type AprenderData,
  type CriancaDaTrilha,
  type CursoEmAndamento,
  notaDoCurso,
  ordemDeContinuar,
} from '@/lib/aprender-cursos'
import { lessonNumbers, nextLessonOf } from '@/lib/course-outline'
import { FALHOU, lido, type Read } from '@/lib/home-data'
import { prazoDoCurso, soCompras } from '@/lib/inicio-adulto'
import {
  bandTrackCards,
  continueWatching,
  learnCoursesOf,
  proximoEstudo,
  type SavedCourseRef,
  withParentCourses,
} from '@/lib/learn-shelves'
import type { CatalogCourseView, CourseCollectionPreviewEntry } from '@/lib/types'
import { readFrameChildren } from '@/server/family-children'
import {
  listCatalog,
  listMyCourses,
  listParentCatalog,
  listParentCourses,
  listSavedCoursesReadonly,
} from '@/server/members'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { ler, readNextSteps } from './aprender-leituras'

/**
 * As leituras das telas de cursos de Aprender (Mesa da família, lote 4): o Aprender, a trilha e o
 * curso. Tudo em paralelo e em melhor esforço: cada parte vira um `Read<T>` e a que falha mostra
 * "Não deu para ler agora" sozinha, sem virar zero nem lista vazia. As regras e os tipos ficam em
 * `lib/aprender-cursos.ts`; as páginas só montam.
 *
 * As leituras novas (as anotações, o detalhe do curso, as trilhas) passam por `shell.members`: a
 * chamada que lança vira `falhou` como as outras.
 */

/** O curso começado com a próxima aula (do detalhe) e a anotação dele. */
async function readEmAndamento(
  course: CursoEmAndamento['course'],
  notes: Read<CourseNextStepEntry[]>,
): Promise<CursoEmAndamento> {
  const detail = await ler(
    () =>
      shell.members.getMyCourseReadonly(
        course.courseSlug,
        course.forParents ? { parents: true } : undefined,
      ),
    (reply) => {
      const study = reply.status === 200 ? studyCourseOf(reply.body) : null
      return study ? lido(study) : FALHOU
    },
  )
  const next = detail.state === 'ok' ? nextLessonOf(detail.value) : null
  const numbers = detail.state === 'ok' ? lessonNumbers(detail.value.modules) : null
  const entry = notes.state === 'ok' ? notaDoCurso(notes.value, course) : null
  return {
    course,
    proxima:
      next && !next.lesson.completed && !next.lesson.locked
        ? { number: next.number, lessonId: next.lesson.id, title: next.lesson.title }
        : null,
    nota:
      notes.state !== 'ok'
        ? FALHOU
        : lido(
            entry
              ? {
                  text: entry.text,
                  lessonNumber:
                    entry.lessonNumber ??
                    (entry.lessonId ? (numbers?.get(entry.lessonId) ?? null) : null),
                  updatedAt: entry.updatedAt,
                }
              : null,
          ),
  }
}

/** "A trilha das crianças": a faixa de cada criança e o guia dela (um curso para responsáveis). */
async function readCriancas(
  parentCatalog: Promise<readonly CatalogCourseView[] | null>,
): Promise<{ temCrianca: boolean; criancas: Read<CriancaDaTrilha[]> | null }> {
  const session = await getSession().catch(() => null)
  const [frame, bands, catalog] = await Promise.all([
    readFrameChildren(session).catch(() => null),
    Promise.resolve()
      .then(() => shell.members.ageBandsReadonly())
      .catch(() => null),
    parentCatalog,
  ])
  if (!frame) return { temCrianca: false, criancas: null }
  if (!frame.temCrianca) return { temCrianca: false, criancas: null }
  // O diretório respondeu que há criança, mas sem nomes: a leitura falhou.
  if (!frame.criancas.length) return { temCrianca: true, criancas: FALHOU }
  const parentById = new Map((catalog ?? []).map((course) => [course.courseId, course]))
  const guias = new Map(
    (bands?.bands ?? []).flatMap((band) => {
      const course = band.guideCourseId ? parentById.get(band.guideCourseId) : undefined
      return course ? [[band.band, { slug: course.courseSlug, title: course.title }] as const] : []
    }),
  )
  return {
    temCrianca: true,
    criancas: lido(
      frame.criancas.map((child) => ({
        id: child.id,
        name: child.name,
        band: child.band,
        guia: child.band ? (guias.get(child.band) ?? null) : null,
      })),
    ),
  }
}

export type AprenderRead =
  | { kind: 'aprender'; data: AprenderData }
  | { kind: 'previa'; courses: CourseCollectionPreviewEntry[] }

/**
 * O Aprender (prancha Aprender). Meus cursos é obrigatório (sem ele, erro, como antes); o catálogo
 * do adulto, os cursos para responsáveis, a lista, as trilhas, as anotações e as crianças são cada
 * um em melhor esforço.
 */
export async function readAprender(now: Date = new Date()): Promise<AprenderRead> {
  const collection = await listMyCourses()
  if (collection.status !== 200)
    throw new Error('Não foi possível consultar seus cursos. Tente novamente.')
  if (collection.body?.viewMode === 'content_preview')
    return { kind: 'previa', courses: collection.body.courses }
  const myCourses = studyCoursesOf(collection.body)
  if (!myCourses) throw new Error('Não foi possível consultar seus cursos. Tente novamente.')

  // O guia das crianças usa o mesmo catálogo. Diretório e faixas já podem ser lidos
  // enquanto a vitrine responde. Salvos e trilhas não atrasam a busca da próxima aula.
  const catalogoPais = listParentCatalog()
    .then((reply) =>
      reply.status === 200 && Array.isArray(reply.body?.courses) ? reply.body.courses : null,
    )
    .catch(() => null)
  const tracksRead = Promise.resolve()
    .then(() => shell.members.bandTracksReadonly())
    .catch(() => null)
  const complementos = Promise.all([
    listSavedCoursesReadonly().catch(() => null),
    tracksRead,
    readCriancas(catalogoPais),
  ])
  const [catalog, parentCourses, parentCollection, notes] = await Promise.all([
    listCatalog().catch(() => null),
    catalogoPais,
    listParentCourses().catch(() => null),
    readNextSteps(),
  ])
  const catalogAvailable = catalog?.status === 200 && Array.isArray(catalog.body?.courses)
  const adultCourses = learnCoursesOf(
    catalogAvailable ? (catalog.body?.courses ?? []) : [],
    myCourses,
  )
  // As duas vitrines têm disponibilidade independente: a falha de uma não comprova a outra vazia.
  const parentStudy =
    parentCollection?.status === 200 ? studyCoursesOf(parentCollection.body) : null
  const parentAvailable = parentCourses !== null && parentStudy !== null
  const matriculas = withParentCourses(myCourses, parentStudy ?? [])
  const porId = new Map(matriculas.map((c) => [c.courseId, c]))
  const courses = withParentCourses(
    adultCourses,
    parentAvailable && parentCourses && parentStudy
      ? learnCoursesOf(parentCourses, parentStudy, { forParents: true })
      : [],
  ).map((c) => {
    const item = porId.get(c.courseId)
    return c.hasAccess && item?.accessReason === 'direct-purchase'
      ? { ...c, compraAvulsa: true, prazo: prazoDoCurso(item) }
      : c
  })
  const watching = ordemDeContinuar(
    continueWatching(courses),
    notes.state === 'ok' ? notes.value : null,
  )
  const conviteRead = complementos
    .then(async ([, , family]) => {
      if (
        !catalogAvailable ||
        !parentAvailable ||
        family.temCrianca ||
        !soCompras(matriculas) ||
        !courses.some((c) => c.compraAvulsa && (c.progress?.completedLessons ?? 0) > 0)
      )
        return false
      return (await shell.familyPlans.readFamilyPlan()).state === 'none'
    })
    .catch(() => false)
  if (watching.length > 1) {
    const primeiro = proximoEstudo(await tracksRead, matriculas)
    const index = watching.findIndex((c) => c.courseId === primeiro?.courseId)
    if (index > 0) watching.unshift(...watching.splice(index, 1))
  }

  const [emAndamento, [savedRead, tracks, family], convite] = await Promise.all([
    Promise.all(watching.slice(0, 2).map((course) => readEmAndamento(course, notes))),
    complementos,
    conviteRead,
  ])
  const saved: SavedCourseRef[] | null =
    savedRead?.status === 200 && Array.isArray(savedRead.body?.courses)
      ? [...savedRead.body.courses]
      : null

  return {
    kind: 'aprender',
    data: {
      courses,
      convite,
      catalogo: catalogAvailable ? 'ok' : 'falhou',
      paraResponsaveis: parentAvailable ? 'ok' : 'falhou',
      saved,
      trilhas: tracks ? lido(bandTrackCards(tracks)) : FALHOU,
      emAndamento,
      criancas: family.criancas,
      temCrianca: family.temCrianca,
      agora: now.toISOString(),
    },
  }
}

export type TrilhaRead =
  | { kind: 'trilha'; track: LearnerTrackView; outras: LearnerTracksView | null; locked: string[] }
  | { kind: 'previa'; courses: CourseCollectionPreviewEntry[] }
  | { kind: 'nao-encontrada' }
  | { kind: 'falhou' }

/**
 * Uma trilha (prancha Trilha): a trilha, as outras trilhas do adulto ("Outras trilhas") e os cursos
 * dela que a conta não tem (o cadeado leva ao pacote). A prévia da equipe não lê fato nenhum.
 */
export async function readTrilha(trackId: string): Promise<TrilhaRead> {
  const collection = await listMyCourses()
  if (collection.status === 200 && collection.body?.viewMode === 'content_preview')
    return { kind: 'previa', courses: collection.body.courses }
  const [track, all, catalog] = await Promise.all([
    shell.members.bandTrackReadonly(trackId).catch(() => null),
    Promise.resolve()
      .then(() => shell.members.bandTracksReadonly())
      .catch(() => null),
    listCatalog().catch(() => null),
  ])
  if (track === 'not-found') return { kind: 'nao-encontrada' }
  if (track === null) return { kind: 'falhou' }
  const access = new Map(
    (catalog?.status === 200 ? (catalog.body?.courses ?? []) : []).map((course) => [
      course.courseId,
      course.hasAccess,
    ]),
  )
  return {
    kind: 'trilha',
    track,
    outras: all,
    locked: track.items.flatMap((item) =>
      item.kind === 'course' && access.get(item.id) === false ? [item.id] : [],
    ),
  }
}
