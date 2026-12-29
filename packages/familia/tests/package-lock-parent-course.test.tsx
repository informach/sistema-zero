import { describe, expect, mock, test } from 'bun:test'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { renderToStaticMarkup } from 'react-dom/server'

/**
 * O cadeado do curso para pais no Família (#32): com a oferta de venda do curso (`salesOfferRef`,
 * produto do Kids), "Só este curso" compra aqui mesmo pelo mini checkout.
 *
 * ⚠️ `mock.module` não é isolado por arquivo no bun: espalhar o módulo atual mantém os outros
 * exports para quem mais o importa.
 */
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({ push() {}, replace() {}, prefetch() {}, back() {}, refresh() {} }),
}))
const { PackageLockView, precoDoCursoSozinho } = await import(
  '../src/components/familia/package/package-lock-view'
)

const offer: CommerceCatalogOffer = {
  id: '40000000-0000-4000-8000-000000000009',
  slug: 'vilao-em-aliado',
  name: 'Transformando o vilão em aliado',
  status: 'active',
  isAvailable: true,
  priceCents: 9700,
  pricingMode: 'one_time',
  billingIntervalMonths: null,
  installmentsMax: null,
  accessMode: 'fixed',
  accessDurationValue: 6,
  accessDurationUnit: 'months',
  product: {
    id: '50000000-0000-4000-8000-000000000009',
    audience: 'kids',
    sku: 'VILAO-ALIADO',
    name: 'Vilão em aliado',
    status: 'active',
  },
  content: null,
  includes: [],
}
const base = {
  title: 'Este curso faz parte do pacote da família',
  courseTitle: 'Transformando o vilão em aliado',
  courseSalesUrl: null,
  credit: null,
  back: { href: '/aprender', label: 'Aprender' },
  muralShortcut: false,
}

describe('o cadeado do curso para pais', () => {
  test('com oferta própria: "Só este curso" e a compra aqui mesmo', () => {
    const html = renderToStaticMarkup(
      <PackageLockView
        {...base}
        courseOffer={{ offer, courseSlug: 'vilao-em-aliado', coverImageUrl: null }}
      />,
    )
    expect(html).toContain('Só este curso')
    // Mesa da família, lote 6: o botão é "Só este curso", com o preço e o prazo ao lado.
    expect(html).toContain('Prefere só este curso?')
    expect(html).toMatch(/R\$\s97 · acesso por 6 meses/)
    expect(html).toContain('Quem assina o pacote já tem este curso.')
    expect(html).toContain('href="/conta/assinar"')
  })

  test('compra permanente da Escola de Pais', () => {
    expect(
      precoDoCursoSozinho({
        ...offer,
        priceCents: 4700,
        accessMode: 'lifetime',
        accessDurationUnit: null,
        accessDurationValue: null,
      }),
    ).toMatch(/R\$\s47 · acesso permanente/)
  })

  test('sem oferta à venda, só o pacote', () => {
    expect(renderToStaticMarkup(<PackageLockView {...base} />)).not.toContain('Só este curso')
  })
})
