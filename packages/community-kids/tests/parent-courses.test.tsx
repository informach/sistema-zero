import { afterEach, describe, expect, mock, test } from 'bun:test'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { isLessonPath } from '@sistemazero/member-shell/lib/lesson-path'
import { render, screen, within } from '@testing-library/react'
import { HelpContent } from '../src/app/pais/ajuda/help-content'
import { ParentLessonFrame } from '../src/app/pais/cursos/[slug]/aulas/[lessonId]/parent-lesson-frame'
import {
  ParentCourseClosed,
  ParentCourseView,
} from '../src/app/pais/cursos/[slug]/parent-course-view'
import { ParentCoursesView } from '../src/app/pais/cursos/parent-courses-view'
import { parentCourseHref, parentDoubtHref } from '../src/app/pais/parent-routes'
import type {
  CatalogCourseView,
  CourseDetailView,
  MyCourseView,
  TeacherThreadSummaryView,
} from '../src/lib/types'

let pathname = '/pais/cursos'
mock.module('next/navigation', () => ({
  useRouter: () => ({ refresh: () => {}, push: () => {}, replace: () => {} }),
  usePathname: () => pathname,
}))

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})
// O menu lê os filhos em /api/profiles: aqui ele recebe uma lista vazia.
globalThis.fetch = Object.assign(
  mock(async (input: RequestInfo | URL) =>
    Response.json(
      String(input).startsWith('/api/commerce/promotions') ? { items: [] } : { profiles: [] },
    ),
  ),
  { preconnect: originalFetch.preconnect },
)

/** A oferta de venda do guia (Lote 6, 25/11/2026): o preço e a garantia dos cartões. */
const saleOffer: CommerceCatalogOffer = {
  id: '40000000-0000-4000-8000-000000000010',
  slug: 'guia-pais-1-ano',
  name: 'Transformando o vilão em aliado (1 ano)',
  status: 'active',
  isAvailable: true,
  priceCents: 2700,
  pricingMode: 'one_time',
  billingIntervalMonths: null,
  installmentsMax: 3,
  accessMode: 'fixed',
  accessDurationValue: 12,
  accessDurationUnit: 'months',
  guaranteeDays: 7,
  product: {
    id: '50000000-0000-4000-8000-000000000010',
    audience: 'kids',
    sku: 'guia-pais',
    name: 'Transformando o vilão em aliado',
    status: 'active',
    kind: 'course',
  },
  content: { allowsCoupon: true },
  includes: [],
}
const progress = (completedLessons: number, totalLessons: number) => ({
  completedLessons,
  totalLessons,
  percent: Math.round((completedLessons / totalLessons) * 100),
  lastCompletedAt: null,
})

function catalog(over: Partial<CatalogCourseView> = {}): CatalogCourseView {
  return {
    courseId: 'c1',
    courseSlug: 'ajudar-sem-fazer-por-eles',
    title: 'Ajudar sem fazer por eles',
    subtitle: 'Como ajudar quando seus filhos travam.',
    coverImageUrl: null,
    hasAccess: true,
    salesPageUrl: null,
    accessReason: 'parents',
    ...over,
  } as CatalogCourseView
}

function mine(over: Partial<MyCourseView> = {}): MyCourseView {
  return {
    courseId: 'c1',
    courseSlug: 'ajudar-sem-fazer-por-eles',
    title: 'Ajudar sem fazer por eles',
    subtitle: 'Como ajudar quando seus filhos travam.',
    coverImageUrl: null,
    access: { accessType: 'all_kids_courses', expiresAt: null },
    progress: progress(2, 5),
    continueLessonId: 'l3',
    accessReason: 'parents',
    ...over,
  } as MyCourseView
}

describe('endereços dos cursos para pais', () => {
  // A aba do filho (`childTabOf`) mudou com a página do filho para o Família
  // (`packages/familia/tests/parent-courses.test.tsx`).
  test('curso, aula e dúvida', () => {
    expect(parentCourseHref('ajudar')).toBe('/pais/cursos/ajudar')
    expect(parentCourseHref('ajudar', 'l1')).toBe('/pais/cursos/ajudar/aulas/l1')
    expect(parentDoubtHref('t1')).toBe('/pais/ajuda/duvidas/t1')
  })

  test('a aula do curso para pais entra no regime de aula', () => {
    expect(isLessonPath('/pais/cursos/ajudar/aulas/l1')).toBe(true)
    expect(isLessonPath('/cursos/cade/aulas/l1')).toBe(true)
    expect(isLessonPath('/pais/cursos/ajudar')).toBe(false)
  })

  test('na aula, a moldura dos pais tem a alça que abre a lista de aulas', () => {
    pathname = '/pais/cursos/ajudar/aulas/l1'
    try {
      render(
        <ParentLessonFrame viewerId="conta" parentName="Helena">
          <p>aula</p>
        </ParentLessonFrame>,
      )
      expect(screen.getByRole('button', { name: 'Mostrar lista de aulas' })).toBeTruthy()
    } finally {
      pathname = '/pais/cursos'
    }
  })
})

describe('Cursos para pais', () => {
  test('o curso em andamento continua de onde parou e cada curso tem o seu selo', () => {
    render(
      <ParentCoursesView
        parentName="Helena"
        catalog={[
          catalog(),
          catalog({ courseId: 'c2', courseSlug: 'tela-que-constroi', title: 'Tela que constrói' }),
          catalog({
            courseId: 'c3',
            courseSlug: 'conversas',
            title: 'Conversas sobre o que eles criaram',
          }),
        ]}
        mine={[
          mine(),
          mine({
            courseId: 'c3',
            courseSlug: 'conversas',
            title: 'Conversas sobre o que eles criaram',
            progress: progress(3, 3),
          }),
        ]}
        failed={false}
      />,
    )
    const main = screen.getByRole('main')
    expect(within(main).getByText('Todos estão incluídos na sua assinatura.', { exact: false }))
    expect(
      within(main).getByRole('link', { name: 'Continuar de onde parei' }).getAttribute('href'),
    ).toBe('/pais/cursos/ajudar-sem-fazer-por-eles/aulas/l3')
    expect(within(main).getByText('Concluído')).toBeTruthy()
    expect(
      within(main)
        .getByRole('link', { name: /Tela que constrói/ })
        .getAttribute('href'),
    ).toBe('/pais/cursos/tela-que-constroi')
  })

  test('quem não assina vê o curso fechado, sem a frase da assinatura', () => {
    render(<ParentCoursesView catalog={[catalog({ hasAccess: false })]} mine={[]} failed={false} />)
    const main = screen.getByRole('main')
    expect(within(main).getByText('Ver o curso')).toBeTruthy()
    expect(within(main).queryByText(/incluídos na sua assinatura/)).toBeNull()
  })

  test('Lote 6: o cartão do curso fechado mostra as aulas e o preço da oferta de venda', () => {
    render(
      <ParentCoursesView
        catalog={[
          catalog({
            hasAccess: false,
            courseSlug: 'transformando-o-vilao-em-aliado',
            title: 'Transformando o vilão em aliado',
            lessonsCount: 7,
            salesOfferRef: saleOffer.slug,
          }),
        ]}
        offers={{ 'transformando-o-vilao-em-aliado': saleOffer }}
        mine={[]}
        failed={false}
      />,
    )
    const main = screen.getByRole('main')
    const text = (main.textContent ?? '').replace(/\u00a0/g, ' ')
    expect(text).toContain('7 aulas')
    expect(text).toContain('Apostila e certificado')
    expect(text).toContain('R$ 27')
    expect(text).toContain('Curso para pais')
  })

  test('falha na leitura vira recado, não erro', () => {
    render(<ParentCoursesView catalog={[]} mine={[]} failed />)
    expect(
      screen.getByText('Não conseguimos carregar os cursos agora. Tente de novo daqui a pouco.'),
    ).toBeTruthy()
  })
})

describe('o curso fechado com a oferta de venda (Lote 6, 25/11/2026)', () => {
  const guia = () =>
    catalog({
      hasAccess: false,
      courseSlug: 'transformando-o-vilao-em-aliado',
      title: 'Transformando o vilão em aliado',
      lessonsCount: 7,
      salesOfferRef: saleOffer.slug,
    })
  test('capa com a promessa, o que muda, quem conduz e a compra pelo mini checkout', () => {
    render(<ParentCourseClosed course={guia()} offer={saleOffer} />)
    const main = screen.getByRole('main')
    const text = (main.textContent ?? '').replace(/\u00a0/g, ' ')
    expect(within(main).getByRole('heading', { level: 1 }).textContent).toBe(
      'Transformando o vilão em aliado',
    )
    expect(text).toContain('7 aulas curtas em vídeo')
    expect(text).toContain('O erro pesa menos')
    expect(text).toContain('Eu sou a Helena')
    expect(within(main).getByRole('heading', { name: 'Liberar este curso' })).toBeTruthy()
    expect(text).toContain('R$ 27')
    expect(text).toContain('pagamento único, sem assinatura')
    expect(text).toContain('Acesso por 1 ano')
    expect(text).toContain('7 dias de garantia')
    expect(within(main).getByRole('button', { name: 'Comprar este curso' })).toBeTruthy()
    // A compra é na plataforma: nada de link para a página de venda nem promessa de vitalício.
    expect(text).not.toMatch(/vitalíci|sem prazo/i)
    expect(within(main).queryByRole('link', { name: /Comprar este curso/ })).toBeNull()
  })
  test('sem oferta de venda, os caminhos de antes', () => {
    render(<ParentCourseClosed course={guia()} offer={null} />)
    expect(screen.getByRole('heading', { name: 'Como liberar este curso' })).toBeTruthy()
    expect(screen.getByText(/A assinatura libera todos os cursos para pais/)).toBeTruthy()
  })
})

describe('a página do curso para pais', () => {
  const course = {
    id: 'c1',
    slug: 'ajudar-sem-fazer-por-eles',
    title: 'Ajudar sem fazer por eles',
    subtitle: 'Como ajudar quando seus filhos travam.',
    description: null,
    coverImageUrl: null,
    access: { accessType: 'all_kids_courses', expiresAt: null },
    progress: progress(1, 3),
    continueLessonId: 'l2',
    myRating: null,
    salesPageUrl: null,
    materialLessonIds: ['l3'],
    accessReason: 'parents',
    modules: [
      {
        id: 'm1',
        title: 'Entender o momento deles',
        summary: 'Por que eles chamam você.',
        sortOrder: 0,
        lessons: [
          {
            id: 'l1',
            slug: 'l1',
            title: 'O que acontece quando eles travam',
            sortOrder: 0,
            estimatedMinutes: 9,
            completed: true,
            locked: false,
          },
          {
            id: 'l2',
            slug: 'l2',
            title: 'Quando eles pedem ajuda',
            sortOrder: 1,
            estimatedMinutes: 12,
            completed: false,
            locked: false,
          },
          {
            id: 'l3',
            slug: 'l3',
            title: 'Perguntas que destravam',
            sortOrder: 2,
            estimatedMinutes: 10,
            completed: false,
            locked: true,
          },
        ],
      },
    ],
  } as unknown as CourseDetailView

  test('módulos, aulas e o continuar levam à aula na área dos pais', () => {
    render(<ParentCourseView parentName="Helena" course={course} />)
    const main = screen.getByRole('main')
    expect(within(main).getByText(/Curso para pais · 3 aulas · cerca de 31 min/)).toBeTruthy()
    expect(
      within(main).getByRole('link', { name: 'Continuar de onde parei' }).getAttribute('href'),
    ).toBe('/pais/cursos/ajudar-sem-fazer-por-eles/aulas/l2')
    expect(
      within(main).getByRole('link', { name: 'Quando eles pedem ajuda' }).getAttribute('href'),
    ).toBe('/pais/cursos/ajudar-sem-fazer-por-eles/aulas/l2')
    expect(within(main).getByText('Abre quando a anterior for concluída')).toBeTruthy()
    expect(within(main).getByText('Continue aqui')).toBeTruthy()
    expect(within(main).getByRole('heading', { name: 'Materiais de apoio' })).toBeTruthy()
    expect(within(main).getByRole('link', { name: 'Ver suas dúvidas' }).getAttribute('href')).toBe(
      '/pais/ajuda#duvidas',
    )
  })

  test('curso fechado: a Comunidade e a compra só deste curso', () => {
    render(
      <ParentCourseClosed
        course={catalog({ hasAccess: false, salesPageUrl: 'https://exemplo.com/curso' })}
      />,
    )
    const main = screen.getByRole('main')
    expect(within(main).getByRole('heading', { name: 'Como liberar este curso' })).toBeTruthy()
    expect(
      within(main)
        .getByRole('link', { name: /Comprar este curso/ })
        .getAttribute('href'),
    ).toBe('https://exemplo.com/curso')
    expect(within(main).getByRole('link', { name: /Conhecer a Comunidade/ })).toBeTruthy()
    expect(within(main).getByRole('button', { name: /Atualizar o acesso/ })).toBeTruthy()
  })
})

describe('Ajuda: as dúvidas dos cursos para pais', () => {
  const doubt: TeacherThreadSummaryView = {
    id: 't1',
    subject: { kind: 'adult_account', accountId: 'conta' },
    lastMessageSequence: 2,
    audience: 'kids',
    contextType: 'lesson_section',
    contextRef: 'l2:s1',
    courseId: 'c1',
    lessonId: 'l2',
    title: 'Quando eles pedem ajuda · O primeiro minuto',
    lastMessageAt: '2026-11-14T15:00:00.000Z',
    createdAt: '2026-11-14T14:00:00.000Z',
    lastMessagePreview: 'Obrigado!',
    lastMessageRole: 'teacher',
    messageCount: 2,
    unread: true,
    workflowStatus: 'waiting_student',
  }

  test('a lista aparece depois da primeira dúvida e leva à conversa', () => {
    render(<HelpContent parentName="Helena" doubts={[doubt]} />)
    const region = screen.getByRole('region', { name: 'Suas dúvidas sobre os cursos' })
    const link = within(region).getByRole('link', { name: /O primeiro minuto/ })
    expect(link.getAttribute('href')).toBe('/pais/ajuda/duvidas/t1')
    expect(within(region).getByText('Nova resposta')).toBeTruthy()
    expect(within(region).getByText(/Respondida/)).toBeTruthy()
  })

  test('sem dúvidas, a parte não aparece; as perguntas dos cursos sim', () => {
    render(<HelpContent parentName="Helena" />)
    expect(screen.queryByRole('region', { name: 'Suas dúvidas sobre os cursos' })).toBeNull()
    expect(screen.getByText('Fazer um curso gasta os créditos do Zappy?')).toBeTruthy()
  })
})
