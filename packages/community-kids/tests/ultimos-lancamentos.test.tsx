import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { CursosNovos } from '../src/components/kids/inicio/cursos-novos'
import type { MyCourseView } from '../src/lib/types'
import {
  acaoDoLancamento,
  cursoDoDestaque,
  ultimosLancamentos,
} from '../src/lib/ultimos-lancamentos'

/** "Últimos lançamentos" do Início (14/12/2026): os cursos mais novos da faixa da criança. */

const curso = (
  slug: string,
  publishedAt: string | null | undefined,
  extra: Partial<MyCourseView> = {},
): MyCourseView => ({
  courseId: `id-${slug}`,
  courseSlug: slug,
  title: `Curso ${slug}`,
  subtitle: null,
  coverImageUrl: `/capa-${slug}.png`,
  access: { accessType: 'course', expiresAt: null },
  progress: { completedLessons: 0, totalLessons: 13, percent: 0 },
  continueLessonId: null,
  ...(publishedAt !== undefined ? { publishedAt } : {}),
  ageBand: 'faisca',
  allAges: false,
  ...extra,
})

describe('ultimosLancamentos', () => {
  test('os três mais novos da faixa, do mais novo para o mais antigo, sem data no fim', () => {
    const lista = [
      curso('a', '2026-10-01T00:00:00.000Z'),
      curso('b', null),
      curso('c', '2026-12-01T00:00:00.000Z'),
      curso('d', '2026-11-01T00:00:00.000Z'),
      curso('e', '2026-09-01T00:00:00.000Z'),
    ]
    expect(
      ultimosLancamentos(lista, { band: 'faisca', excluirSlug: null }).map((c) => c.courseSlug),
    ).toEqual(['c', 'd', 'a'])
    expect(
      ultimosLancamentos([curso('b', null), curso('a', '2026-01-01T00:00:00.000Z')], {
        band: 'faisca',
        excluirSlug: null,
      }).map((c) => c.courseSlug),
    ).toEqual(['a', 'b'])
  })

  test('só a faixa da criança ou "para todas as idades"; sem faixa no curso, fica de fora', () => {
    const lista = [
      curso('outra', '2026-12-05T00:00:00.000Z', { ageBand: 'explorador' }),
      curso('todas', '2026-12-04T00:00:00.000Z', { ageBand: 'explorador', allAges: true }),
      curso('sem-faixa', '2026-12-03T00:00:00.000Z', { ageBand: null }),
      curso('minha', '2026-12-02T00:00:00.000Z'),
    ]
    expect(
      ultimosLancamentos(lista, { band: 'faisca', excluirSlug: null }).map((c) => c.courseSlug),
    ).toEqual(['todas', 'minha'])
    // Sem a faixa da criança, não há filtro.
    expect(ultimosLancamentos(lista, { band: null, excluirSlug: null })).toHaveLength(3)
  })

  test('members antigo (sem os campos novos): não filtra pela faixa', () => {
    const antigo = { ...curso('x', undefined) }
    delete antigo.ageBand
    delete antigo.allAges
    expect(ultimosLancamentos([antigo], { band: 'faisca', excluirSlug: null })).toHaveLength(1)
  })

  test('tira o curso do destaque e o curso sem aulas', () => {
    const lista = [
      curso('destaque', '2026-12-05T00:00:00.000Z'),
      curso('vazio', '2026-12-04T00:00:00.000Z', {
        progress: { completedLessons: 0, totalLessons: 0, percent: 0 },
      }),
      curso('ok', '2026-12-03T00:00:00.000Z'),
    ]
    expect(
      ultimosLancamentos(lista, { band: 'faisca', excluirSlug: 'destaque' }).map(
        (c) => c.courseSlug,
      ),
    ).toEqual(['ok'])
  })
})

describe('acaoDoLancamento e cursoDoDestaque', () => {
  test('o botão: começar, continuar e revisar', () => {
    expect(acaoDoLancamento(curso('a', null))).toBe('Começar agora')
    expect(
      acaoDoLancamento(
        curso('a', null, { progress: { completedLessons: 2, totalLessons: 13, percent: 15 } }),
      ),
    ).toBe('Continuar')
    expect(acaoDoLancamento(curso('a', null, { continueLessonId: 'aula-1' }))).toBe('Continuar')
    expect(
      acaoDoLancamento(
        curso('a', null, { progress: { completedLessons: 13, totalLessons: 13, percent: 100 } }),
      ),
    ).toBe('Rever o curso')
  })

  test('o curso do destaque sai do link dele', () => {
    expect(cursoDoDestaque({ kind: 'course', href: '/cursos/meu%20curso/aulas/x' })).toBe(
      'meu curso',
    )
    expect(cursoDoDestaque({ kind: 'course', href: '/cursos/abc?de=inicio' })).toBe('abc')
    expect(cursoDoDestaque({ kind: 'activity', href: '/cursos/abc' })).toBeNull()
    expect(cursoDoDestaque(null)).toBeNull()
  })
})

describe('CursosNovos', () => {
  const cursos = (n: number) =>
    Array.from({ length: n }, (_, i) => curso(`novo-${i + 1}`, '2026-12-01T00:00:00.000Z'))

  test('do Construtor em diante: até três cartões, com "Ver todos" e a ação de cada um', () => {
    const html = renderToStaticMarkup(<CursosNovos faixa="construtor" courses={cursos(5)} />)
    expect(html).toContain('Últimos lançamentos')
    expect(html).toMatch(/<a [^>]*href="\/trilhas"[^>]*>(?:(?!<\/a>).)*Ver todos</)
    expect(html).toContain('src="/capa-novo-1.png"')
    expect(html).toContain('13 aulas')
    expect(html).toContain('href="/cursos/novo-1?de=inicio"')
    expect(html).toContain('aria-label="Começar agora: Curso novo-1"')
    expect(html).toContain('Curso novo-3')
    expect(html).not.toContain('Curso novo-4')
  })

  test('até o Explorador, uma novidade por vez; sem curso, nada', () => {
    const html = renderToStaticMarkup(<CursosNovos faixa="faisca" courses={cursos(3)} />)
    expect(html).toContain('Novidade!')
    expect(html).toContain('href="/cursos/novo-1?de=inicio"')
    expect(html).not.toContain('Curso novo-2')
    expect(renderToStaticMarkup(<CursosNovos faixa="construtor" courses={[]} />)).toBe('')
  })
})
