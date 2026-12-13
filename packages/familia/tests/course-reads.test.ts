import { describe, expect, test } from 'bun:test'
import type { CourseReadOptions } from '@sistemazero/member-shell/server/clients'
import { createCourseReads } from '../src/server/course-reads-factory'

/**
 * A leitura do curso e da aula no Família (#32): a vitrine adulta primeiro; só o 404 de um slug
 * que está no catálogo dos cursos para pais relê como curso para pais.
 */
type Call = { kind: 'course' | 'lesson'; slug: string; options?: CourseReadOptions }

function fakeMembers(input: {
  adult: number
  parents?: number
  catalog?: { status: number; slugs?: string[] } | 'throws'
}) {
  const calls: Call[] = []
  const status = (options?: CourseReadOptions) =>
    options?.parents ? (input.parents ?? 200) : input.adult
  const reads = createCourseReads<{ who: string }, { lesson: string }>({
    async getMyCourse(slug, options) {
      calls.push({ kind: 'course', slug, options })
      return { status: status(options), body: { who: options?.parents ? 'pais' : 'adulto' } }
    },
    async getLesson(slug, _lessonId, options) {
      calls.push({ kind: 'lesson', slug, options })
      return { status: status(options), body: { lesson: options?.parents ? 'pais' : 'adulto' } }
    },
    async listParentCatalog() {
      if (input.catalog === 'throws') throw new Error('fora do ar')
      const catalog = input.catalog ?? { status: 200, slugs: [] }
      return {
        status: catalog.status,
        body: { courses: (catalog.slugs ?? []).map((courseSlug) => ({ courseSlug })) },
      }
    },
  })
  return { reads, calls }
}

describe('a leitura do curso', () => {
  test('curso da vitrine adulta passa direto, sem consultar o catálogo dos pais', async () => {
    const { reads, calls } = fakeMembers({ adult: 200, catalog: 'throws' })
    const read = await reads.course('jogos-2d')
    expect(read.parents).toBe(false)
    expect(read.result.status).toBe(200)
    expect(calls).toEqual([{ kind: 'course', slug: 'jogos-2d', options: undefined }])
  })

  test('403 e 423 da vitrine adulta não viram curso para pais', async () => {
    for (const adult of [403, 423]) {
      const { reads, calls } = fakeMembers({ adult, catalog: { status: 200, slugs: ['x'] } })
      const read = await reads.course('x')
      expect(read).toEqual({ result: { status: adult, body: { who: 'adulto' } }, parents: false })
      expect(calls.length).toBe(1)
    }
  })

  test('404 de um slug do catálogo dos pais relê como curso para pais', async () => {
    const { reads, calls } = fakeMembers({
      adult: 404,
      catalog: { status: 200, slugs: ['vilao-em-aliado'] },
    })
    const read = await reads.course('vilao-em-aliado')
    expect(read.parents).toBe(true)
    expect(read.result.body).toEqual({ who: 'pais' })
    expect(calls.at(-1)).toEqual({
      kind: 'course',
      slug: 'vilao-em-aliado',
      options: { parents: true },
    })
  })

  test('404 fora do catálogo dos pais permanece ausência comprovada', async () => {
    const { reads } = fakeMembers({ adult: 404, catalog: { status: 200, slugs: ['outro'] } })
    expect((await reads.course('vilao-em-aliado')).result.status).toBe(404)
  })

  test('falha do catálogo dos pais não é inexistência de curso ou aula', async () => {
    for (const catalog of [{ status: 503, slugs: ['vilao-em-aliado'] }, 'throws' as const]) {
      const { reads, calls } = fakeMembers({ adult: 404, catalog })
      await expect(reads.course('vilao-em-aliado')).rejects.toThrow(
        'catálogo dos cursos para adultos',
      )
      await expect(reads.lesson('vilao-em-aliado', 'aula-1')).rejects.toThrow(
        'catálogo dos cursos para adultos',
      )
      expect(calls.filter((call) => call.options?.parents).length).toBe(0)
    }
  })

  test('o curso para pais sem acesso volta como veio (403), marcado como curso para pais', async () => {
    const { reads } = fakeMembers({
      adult: 404,
      parents: 403,
      catalog: { status: 200, slugs: ['vilao-em-aliado'] },
    })
    const read = await reads.course('vilao-em-aliado')
    expect(read.parents).toBe(true)
    expect(read.result.status).toBe(403)
  })
})

describe('a leitura da aula', () => {
  test('aula da vitrine adulta: curso e aula juntos, sem reler', async () => {
    const { reads, calls } = fakeMembers({ adult: 200 })
    const read = await reads.lesson('jogos-2d', 'aula-1')
    expect(read.parents).toBe(false)
    expect(read.lesson.body).toEqual({ lesson: 'adulto' })
    expect(calls.length).toBe(2)
  })

  test('curso para pais: relê o curso E a aula como curso para pais', async () => {
    const { reads, calls } = fakeMembers({
      adult: 404,
      catalog: { status: 200, slugs: ['vilao-em-aliado'] },
    })
    const read = await reads.lesson('vilao-em-aliado', 'aula-1')
    expect(read.parents).toBe(true)
    expect(read.course.body).toEqual({ who: 'pais' })
    expect(read.lesson.body).toEqual({ lesson: 'pais' })
    expect(
      calls
        .filter((call) => call.options?.parents)
        .map((call) => call.kind)
        .sort(),
    ).toEqual(['course', 'lesson'])
  })

  test('404 de curso que não é para pais: fica o 404 do curso', async () => {
    const { reads } = fakeMembers({ adult: 404, catalog: { status: 200, slugs: [] } })
    const read = await reads.lesson('sumiu', 'aula-1')
    expect(read.parents).toBe(false)
    expect(read.course.status).toBe(404)
  })
})
