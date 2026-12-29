import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { CatalogCourseCard } from '../src/components/community/catalog-course-card'
import { comebackSubscriptionId, lockedCourseLink } from '../src/lib/continuity'
import type { CatalogCourseView } from '../src/lib/types'

/**
 * Entradas para o pacote da família: curso bloqueado e retorno em Compras.
 */

describe('curso bloqueado: o cadeado que mostra valor', () => {
  test('leva ao /pacote do curso, na mesma aba; sem o curso, ao cadeado geral', () => {
    expect(lockedCourseLink({ courseSlug: 'curso-x' })).toEqual({
      href: '/pacote?curso=curso-x',
      label: 'Ver como abrir',
      note: 'Faz parte do pacote da família.',
    })
    expect(lockedCourseLink(null).href).toBe('/pacote')
    expect(lockedCourseLink(undefined).href).toBe('/pacote')
  })

  const course = (salesPageUrl: string | null) =>
    ({
      courseId: '00000000-0000-4000-8000-000000000001',
      courseSlug: 'curso-x',
      title: 'Curso X',
      hasAccess: false,
      salesPageUrl,
      coverImageUrl: null,
      milestones: null,
    }) as unknown as CatalogCourseView

  test('o cartão do catálogo abre o cadeado, nunca a oferta antiga da Comunidade', () => {
    for (const url of [null, 'https://exemplo.com/curso']) {
      const html = renderToStaticMarkup(
        <CatalogCourseCard
          course={course(url)}
          progress={null}
          locked={lockedCourseLink(course(url))}
        />,
      )
      expect(html).toContain('Ver como abrir')
      expect(html).toContain('href="/pacote?curso=curso-x"')
      expect(html).not.toContain('target="_blank"')
      expect(html).not.toContain('comunidade-dos-criadores')
    }
  })
})

describe('o pacote da família em Compras, depois da assinatura encerrada', () => {
  const sub = (id: string, status: string, description: string | null, createdAt: string) => ({
    id,
    status,
    description,
    createdAt,
  })
  const ADULT = 'Comunidade dos Criadores (adultos)'

  test('só a assinatura adulta Encerrada mais recente ganha o botão', () => {
    expect(
      comebackSubscriptionId([
        sub('a', 'EXPIRED', ADULT, '2026-01-01T00:00:00Z'),
        sub('b', 'EXPIRED', ADULT, '2026-05-01T00:00:00Z'),
      ]),
    ).toBe('b')
    expect(comebackSubscriptionId([sub('a', 'EXPIRED', ADULT, '2026-01-01')])).toBe('a')
  })

  test('Cancelada ainda tem acesso: sem botão', () => {
    expect(comebackSubscriptionId([sub('a', 'CANCELED', ADULT, '2026-05-01')])).toBeNull()
    expect(
      comebackSubscriptionId([
        sub('a', 'EXPIRED', ADULT, '2026-01-01'),
        sub('b', 'CANCELED', ADULT, '2026-05-01'),
      ]),
    ).toBeNull()
  })

  test('com outra adulta Ativa, nenhuma; a Pendente não segura o botão', () => {
    expect(
      comebackSubscriptionId([
        sub('a', 'EXPIRED', ADULT, '2026-01-01'),
        sub('b', 'ACTIVE', ADULT, '2026-05-01'),
      ]),
    ).toBeNull()
    expect(
      comebackSubscriptionId([
        sub('a', 'EXPIRED', ADULT, '2026-01-01'),
        sub('b', 'PENDING', ADULT, '2026-05-01'),
      ]),
    ).toBe('a')
  })

  test('a Comunidade Kids da mesma conta e outros produtos não ganham o botão', () => {
    // A oferta principal Kids cobra como "Comunidade dos Criadores", sem "(adultos)".
    expect(
      comebackSubscriptionId([sub('a', 'EXPIRED', 'Comunidade dos Criadores', '2026-01-01')]),
    ).toBeNull()
    expect(comebackSubscriptionId([sub('a', 'EXPIRED', 'Outro produto', '2026-01-01')])).toBeNull()
    expect(comebackSubscriptionId([sub('a', 'EXPIRED', null, '2026-01-01')])).toBeNull()
    expect(comebackSubscriptionId([])).toBeNull()
  })
})
