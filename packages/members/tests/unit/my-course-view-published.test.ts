import { describe, expect, it } from 'bun:test'
import { toMyCourseView } from '../../src/application/mappers/views'
import type { Course } from '../../src/domain/course/course'

/**
 * Os "Últimos lançamentos" do Início Kids (14/12/2026, migration 0332): a lista de quem aprende
 * leva a data da primeira ida ao ar e a faixa do curso. Curso montado sem os campos (um leitor
 * antigo) sai sem eles, e a tela os trata como ausentes.
 */
const base = {
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'curso',
  title: 'Curso',
  subtitle: null,
  coverImageUrl: null,
  audience: 'kids',
  level: null,
  track: null,
} as unknown as Course
const access = { accessType: 'subscription', expiresAt: null }
const progress = { completedLessons: 0, totalLessons: 3, percent: 0 }

describe('toMyCourseView: data de publicação e faixa', () => {
  it('leva a data em ISO, a faixa e o "todas as idades"', () => {
    const view = toMyCourseView(
      {
        ...base,
        publishedAt: new Date('2026-12-10T12:00:00.000Z'),
        ageBand: 'faisca',
        allAges: false,
      } as Course,
      access,
      progress,
      null,
    )
    expect(view.publishedAt).toBe('2026-12-10T12:00:00.000Z')
    expect(view.ageBand).toBe('faisca')
    expect(view.allAges).toBe(false)
  })

  it('sem data gravada: null (o curso vai para o fim da lista)', () => {
    const view = toMyCourseView({ ...base, publishedAt: null } as Course, access, progress, null)
    expect(view.publishedAt).toBeNull()
  })

  it('curso sem os campos: a view não os inventa', () => {
    const view = toMyCourseView(base, access, progress, null)
    expect('publishedAt' in view).toBe(false)
    expect('ageBand' in view).toBe(false)
    expect('allAges' in view).toBe(false)
  })
})
