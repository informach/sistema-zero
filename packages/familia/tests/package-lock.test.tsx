import { describe, expect, test } from 'bun:test'
import { FAMILY_PACKAGE_BOARD_TEXT } from '@sistemazero/core/family-commerce'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  PackageLockView,
  type PackageLockViewProps,
} from '../src/components/familia/package/package-lock-view'
import {
  courseBackLink,
  creditCourseNames,
  creditLine,
  muralOpen,
  otherAdultFirstName,
  packageLockHref,
  readPackageLockOrigin,
} from '../src/lib/package-lock'

// "O cadeado que mostra valor" (proposta Família, Avulsos e cadeados).

const NOW = new Date('2026-12-04T12:00:00.000Z')
const PAYMENT = '00000000-0000-4000-8000-000000000001'

describe('de onde a pessoa veio', () => {
  test('ida e volta pela URL, com lista fechada', () => {
    for (const origin of [
      { kind: 'course', slug: 'curso-x' },
      { kind: 'tool', tool: 'pinta' },
      { kind: 'tool', tool: 'estudio-pro' },
      { kind: 'mural' },
      { kind: 'community' },
      { kind: 'general' },
    ] as const) {
      const query = Object.fromEntries(new URL(packageLockHref(origin), 'https://x').searchParams)
      expect(readPackageLockOrigin(query)).toEqual(origin)
    }
  })

  test('o que não está na lista vira o cadeado geral', () => {
    for (const params of [
      { curso: '../conta' },
      { curso: 'https://outro.site' },
      { curso: 'A'.repeat(10) },
      { curso: `a${'b'.repeat(200)}` },
      { ferramenta: 'toString' },
      { ferramenta: '__proto__' },
      { de: 'hasOwnProperty' },
      { de: 'conta' },
      {},
    ])
      expect(readPackageLockOrigin(params)).toEqual({ kind: 'general' })
    expect(readPackageLockOrigin({ curso: ['curso-y', 'curso-z'] })).toEqual({
      kind: 'course',
      slug: 'curso-y',
    })
  })
})

describe('a linha do crédito do curso avulso', () => {
  const view = (courses: { name: string; accessEndsAt: string | null }[]) => ({
    otherAdult: false,
    courses: courses.map((course) => ({ ...course, sourcePaymentId: PAYMENT, authorized: false })),
  })

  test('só cursos com acesso ainda valendo', () => {
    expect(
      creditCourseNames(
        view([
          { name: 'Vigente', accessEndsAt: '2027-01-01T00:00:00.000Z' },
          { name: 'Sem fim', accessEndsAt: null },
          { name: 'Vencido', accessEndsAt: '2026-12-01T00:00:00.000Z' },
        ]),
        NOW,
      ),
    ).toEqual(['Vigente', 'Sem fim'])
    expect(creditCourseNames(null, NOW)).toEqual([])
  })

  test('nomeia o curso quando é um só e nunca diz um valor', () => {
    expect(creditLine([])).toBeNull()
    const one = creditLine(['Transformando o vilão em aliado']) ?? ''
    expect(one).toContain('do seu curso “Transformando o vilão em aliado”')
    expect(one).toContain('Confira o total da assinatura na próxima tela, antes de confirmar.')
    expect(one).not.toMatch(/R\$/)
    expect(creditLine(['A', 'B'])).toContain('de um dos seus cursos avulsos')
  })
})

describe('a volta ao curso e o Mural', () => {
  test('o curso avulso; com mais de um, a lista; sem nenhum, Aprender', () => {
    expect(courseBackLink([{ courseSlug: 'meu-curso', accessReason: 'direct-purchase' }])).toEqual({
      href: '/cursos/meu-curso',
      label: 'Voltar ao meu curso',
    })
    expect(
      courseBackLink([
        { courseSlug: 'a', accessReason: 'direct-purchase' },
        { courseSlug: 'b', accessReason: 'direct-purchase' },
        { courseSlug: 'c', accessReason: 'journey' },
      ]),
    ).toEqual({ href: '/aprender', label: 'Voltar aos meus cursos' })
    expect(courseBackLink([{ courseSlug: 'c', accessReason: 'journey' }]).href).toBe('/aprender')
    expect(courseBackLink(null).label).toBe('Voltar para Aprender')
  })

  test('o Mural só conta como aberto quando o hub diz, com publicar e comentar', () => {
    expect(muralOpen({ status: 200, body: { locked: false, canInteract: true } })).toBe(true)
    expect(muralOpen({ status: 200, body: { canInteract: true } })).toBe(true)
    expect(muralOpen({ status: 200, body: { locked: true, canInteract: true } })).toBe(false)
    expect(muralOpen({ status: 200, body: { canInteract: false } })).toBe(false)
    expect(muralOpen({ status: 503, body: null })).toBe(false)
    expect(muralOpen(null)).toBe(false)
  })
})

describe('o outro adulto da família, em melhor esforço', () => {
  test('o primeiro nome de quem não é você, quando a leitura dá', () => {
    const adults = [
      { firstName: 'Mariana', isYou: true },
      { firstName: 'Rafael', isYou: false },
    ]
    expect(otherAdultFirstName({ status: 200, body: { adults } })).toBe('Rafael')
    expect(
      renderToStaticMarkup(
        <PackageLockView
          title="Este curso faz parte do pacote da família"
          courseTitle="Curso X"
          courseSalesUrl={null}
          credit={null}
          back={{ href: '/cursos/x', label: 'Voltar ao curso' }}
          muralShortcut={false}
          outroAdulto="Rafael"
        />,
      ),
    ).toContain('para você e para Rafael.')
  })

  test('leitura fora, sem família ou sozinho na família: sem nome', () => {
    expect(otherAdultFirstName(null)).toBeNull()
    expect(otherAdultFirstName({ status: 403, body: null })).toBeNull()
    expect(otherAdultFirstName({ status: 200, body: {} })).toBeNull()
    expect(
      otherAdultFirstName({
        status: 200,
        body: { adults: [{ firstName: 'Mariana', isYou: true }] },
      }),
    ).toBeNull()
    expect(
      otherAdultFirstName({ status: 200, body: { adults: [{ firstName: '  ', isYou: false }] } }),
    ).toBeNull()
  })
})

describe('a tela do cadeado', () => {
  const props = (over: Partial<PackageLockViewProps> = {}): PackageLockViewProps => ({
    title: 'Este curso faz parte do pacote da família',
    courseTitle: 'Curso X',
    courseSalesUrl: null,
    credit: null,
    back: { href: '/cursos/meu-curso', label: 'Voltar ao meu curso' },
    muralShortcut: false,
    ...over,
  })

  test('o quadro das portas, um botão para a assinatura, outro para voltar e o cancelamento', () => {
    const html = renderToStaticMarkup(<PackageLockView {...props()} />)
    for (const plan of FAMILY_PACKAGE_BOARD_TEXT.planos) expect(html).toContain(plan.preco)
    expect(html).toContain('R$ 297')
    expect(html).toContain('R$ 3.190')
    // Mesa da família, lote 6: os cinco itens da prancha, o nome em destaque e o detalhe embaixo.
    for (const item of FAMILY_PACKAGE_BOARD_TEXT.itensDoPacote) {
      expect(html).toContain(`<b>${item.titulo}</b>`)
      expect(html).toContain(item.detalhe)
    }
    expect(html).toContain('<b>2 adultos e 2 crianças</b>')
    expect(html).not.toMatch(/\bpais\b/)
    expect(html).toContain('para você e para o outro adulto da casa')
    expect(html).toContain(`ou R$ 3.190 por 12 meses (${FAMILY_PACKAGE_BOARD_TEXT.anualPorMes})`)
    expect(html).toContain('Criança extra: R$ 49,90 por mês')
    expect(html).toContain('href="/conta/assinar"')
    expect(html).toContain('Ver planos e pagamento')
    expect(html).toContain('href="/cursos/meu-curso"')
    expect(html).toContain('Cancelamento pela conta, quando quiser.')
    expect(html).not.toContain('Mural do meu curso')
    expect(html).not.toContain('target="_blank"')
  })

  test('crédito, atalho do Mural e a oferta só do curso, quando existem', () => {
    const html = renderToStaticMarkup(
      <PackageLockView
        {...props({
          credit: creditLine(['Curso Y']),
          muralShortcut: true,
          courseSalesUrl: 'https://sistemazero.com.br/curso-x',
        })}
      />,
    )
    expect(html).toContain('do seu curso “Curso Y”')
    expect(html).toContain('href="/comunidade/mural"')
    expect(html).toContain('Mural do meu curso')
    expect(html).toContain('href="https://sistemazero.com.br/curso-x"')
    expect(html).toContain('(abre em outra aba)')
  })
})
