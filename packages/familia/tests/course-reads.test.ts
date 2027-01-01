import { describe, expect, test } from 'bun:test'
import { createCourseReads } from '../src/server/course-reads-factory'

describe('Catálogo da Família', () => {
  for (const status of [200, 403, 404, 423, 503]) {
    test(`uma só consulta para ${status}`, async () => {
      const calls: string[] = []
      const reads = createCourseReads({
        async getMyCourse(slug) {
          calls.push(slug)
          return { status, body: { forParents: true as const } }
        },
        async getLesson() {
          throw Error('Aula não solicitada')
        },
      })
      const read = await reads.course('curso')
      expect(read.parents).toBe(status === 200)
      expect(read.result.status).toBe(status)
      expect(calls).toEqual(['curso'])
    })
  }
  test('aula e curso em paralelo e sem consultar a lista', async () => {
    const calls: string[] = []
    const reads = createCourseReads<{ forParents?: true; slug: string }, string>({
      async getMyCourse(slug) {
        calls.push(slug)
        await Promise.resolve()
        expect(calls).toEqual(['curso', 'aula'])
        return { status: 200, body: { slug } }
      },
      async getLesson(_slug, id) {
        calls.push(id)
        return { status: 200, body: id }
      },
    })
    const read = await reads.lesson('curso', 'aula')
    expect(read.parents).toBe(false)
    expect(read.lesson.body).toBe('aula')
    expect(calls).toHaveLength(2)
  })
  test('falha de rede não se transforma em catálogo vazio', async () => {
    const reads = createCourseReads({
      async getMyCourse() {
        throw Error('Rede')
      },
      async getLesson() {
        throw Error('Aula')
      },
    })
    await expect(reads.course('curso')).rejects.toThrow('Rede')
  })
})
