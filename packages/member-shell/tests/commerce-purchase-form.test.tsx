import { describe, expect, test } from 'bun:test'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import { renderToStaticMarkup } from 'react-dom/server'
import { perMonthCents, purchaseDialogTitle } from '../src/components/commerce/commerce-copy'
import { OrderSummary, PurchaseForm } from '../src/components/commerce/purchase-form'
import type { PurchaseView } from '../src/lib/commerce'

function offer(
  months: number | null,
  over: Partial<CommerceCatalogOffer> = {},
): CommerceCatalogOffer {
  return {
    id: crypto.randomUUID(),
    slug: months === 12 ? 'plano-anual' : 'plano',
    name: 'Plano',
    status: 'active',
    isAvailable: true,
    priceCents: months === 12 ? 97000 : 9700,
    pricingMode: months === null ? 'one_time' : 'subscription',
    billingIntervalMonths: months,
    installmentsMax: months === null ? 3 : null,
    accessMode: months === null ? 'fixed' : 'billing_cycle',
    accessDurationValue: months === null ? 12 : null,
    accessDurationUnit: months === null ? 'months' : null,
    product: {
      id: '30000000-0000-4000-8000-000000000001',
      sku: 'PLANO',
      name: 'Comunidade dos Criadores',
      audience: 'kids',
      status: 'active',
    },
    content: null,
    includes: [],
    ...over,
  }
}
function view(target: CommerceCatalogOffer, over: Partial<PurchaseView> = {}): PurchaseView {
  return {
    mode: 'purchase',
    checkoutId: crypto.randomUUID(),
    origin: { kind: 'offer', offerRef: target.slug },
    offer: target,
    contact: { nome: 'Responsável', email: 'qa@example.invalid', cpf: '', telefone: '11988887777' },
    birth: '',
    address: null,
    status: 'READY',
    accessGranted: false,
    payment: null,
    termsUrl: '/termos',
    privacyUrl: '/privacidade',
    termsVersion: 'v1',
    config: { kind: 'purchase', offerRef: target.slug },
    ...over,
  }
}
const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
const form = (v: PurchaseView) =>
  text(
    renderToStaticMarkup(
      <PurchaseForm
        view={v}
        busy={false}
        onPay={async () => {}}
        onQuote={async () => ({
          couponCode: 'X',
          listPriceCents: 0,
          discountCents: 0,
          finalPriceCents: 0,
        })}
      />,
    ),
  )

describe('resumo do pedido', () => {
  test.each([
    [1, 'por mês'],
    [3, 'a cada 3 meses'],
    [6, 'a cada 6 meses'],
    [12, 'por ano'],
  ] as const)('mostra o intervalo de cobrança de verdade (%s meses)', (months, label) => {
    const html = text(renderToStaticMarkup(<OrderSummary offer={offer(months)} method="card" />))
    expect(html).toContain(label)
    if (months !== 1) expect(html).not.toContain('por mês')
    expect(html).toContain('Total hoje')
  })
  test('compra avulsa não promete renovação nem acesso vitalício', () => {
    const html = text(renderToStaticMarkup(<OrderSummary offer={offer(null)} method="pix" />))
    expect(html).toContain('Pagamento único, sem assinatura.')
    expect(html).toContain('Acesso por 1 ano')
    expect(html).not.toMatch(/por mês|por ano|vitalíci|sem prazo/i)
  })
  test('garantia e perfis vêm da oferta, nunca de um número fixo', () => {
    const sem = text(renderToStaticMarkup(<OrderSummary offer={offer(12)} method="card" />))
    expect(sem).not.toContain('Garantia')
    expect(sem).not.toContain('perfis')
    const com = text(
      renderToStaticMarkup(
        <OrderSummary
          offer={offer(12, { guaranteeDays: 7, content: { maxProfiles: 3 } })}
          method="card"
        />,
      ),
    )
    expect(com).toContain('Garantia de 7 dias')
    expect(com).toContain('Até 3 perfis de criança na mesma conta')
  })
  test('o cupom cotado muda o total', () => {
    const html = text(
      renderToStaticMarkup(
        <OrderSummary
          offer={offer(null)}
          method="pix"
          coupon={{
            couponCode: 'PAIS10',
            listPriceCents: 9700,
            discountCents: 700,
            finalPriceCents: 9000,
          }}
        />,
      ),
    )
    expect(html).toContain('PAIS10')
    expect(html).toContain('R$ 90')
  })
  test('revisão: o por mês do anual arredonda para cima (12 vezes nunca dá menos que o anual)', () => {
    const anual = offer(12)
    expect(perMonthCents(anual)).toBe(8084)
    expect(perMonthCents(anual) * 12).toBeGreaterThanOrEqual(anual.priceCents)
    expect(perMonthCents(offer(12, { priceCents: 120000 }))).toBe(10000)
  })
  test('revisão: produto avulso que não é curso não é chamado de curso', () => {
    const avulso = offer(null)
    const html = text(renderToStaticMarkup(<OrderSummary offer={avulso} method="pix" />))
    expect(html).toContain('Produto')
    expect(html).not.toContain('Curso')
    expect(purchaseDialogTitle(avulso)).toBe('Finalizar a compra')
    const curso = offer(null, { product: { ...avulso.product, kind: 'course' } })
    expect(text(renderToStaticMarkup(<OrderSummary offer={curso} method="pix" />))).toContain(
      'Curso',
    )
    expect(purchaseDialogTitle(curso)).toBe('Comprar o curso')
  })
  test('revisão: só a Comunidade é "Assinar a Comunidade"; outra assinatura fica neutra', () => {
    const comunidade = offer(1, {
      product: { ...offer(1).product, sku: 'comunidade-dos-criadores' },
    })
    expect(purchaseDialogTitle(comunidade)).toBe('Assinar a Comunidade dos Criadores')
    expect(purchaseDialogTitle(offer(1))).toBe('Fazer a assinatura')
  })
  test('revisão: o resumo do Pix mostra o valor cobrado sem cupom vazio', () => {
    const html = text(
      renderToStaticMarkup(
        <OrderSummary
          offer={offer(null)}
          method="pix"
          coupon={{ couponCode: '', listPriceCents: 9700, discountCents: 0, finalPriceCents: 9700 }}
        />,
      ),
    )
    expect(html).not.toContain(' − ')
  })
})

describe('formulário do mini checkout', () => {
  test('assinatura com os dois planos: anual primeiro, economia calculada e Pix só no anual', () => {
    const monthly = offer(1)
    const annual = offer(12)
    const html = form(view(monthly, { plans: [monthly, annual] }))
    expect(html).toContain('Escolha o plano')
    expect(html.indexOf('Anual')).toBeLessThan(html.indexOf('Mensal'))
    expect(html).toContain('Economize R$ 194')
    expect(html).toContain('R$ 80,84 por mês')
    expect(html).toContain('No plano mensal o pagamento é só no cartão')
    expect(html).toContain('Assinar por R$ 97 ao mês')
    expect(html).not.toContain('Tem um cupom')
  })
  test('anual no Pix: o botão diz o valor; assinatura não aceita cupom', () => {
    const annual = offer(12, { content: { allowsCoupon: true } })
    const html = form(view(annual))
    expect(html).toContain('Gerar o Pix de R$ 970')
    expect(html).toContain('No anual pelo Pix, você paga o ano à vista')
    expect(html).not.toContain('Tem um cupom')
  })
  test('curso avulso: pede só o que falta e mostra o cupom quando a oferta aceita', () => {
    const html = form(view(offer(null, { content: { allowsCoupon: true } })))
    expect(html).toContain('Falta só o seu CPF')
    expect(html).toContain('Tem um cupom?')
    expect(html).toContain('Gerar o Pix')
    expect(html).toContain('O curso abre assim que o Pix cair')
    expect(form(view(offer(null)))).not.toContain('Tem um cupom')
  })
  test('com os dados completos, não pede nada de novo', () => {
    const html = form(
      view(offer(null), {
        contact: {
          nome: 'Responsável',
          email: 'qa@example.invalid',
          cpf: '52998224725',
          telefone: '11988887777',
        },
      }),
    )
    expect(html).toContain('Usamos os dados da sua conta. Não precisa preencher nada de novo.')
    expect(html).toContain('CPF •••.•••.•••-25')
  })
  test('a copy segue a Light Copy: sem exclamação e sem travessão', () => {
    for (const html of [
      form(view(offer(1), { plans: [offer(1), offer(12)] })),
      form(view(offer(null, { content: { allowsCoupon: true } }))),
    ]) {
      expect(html).not.toContain('!')
      expect(html).not.toContain('—')
    }
  })
})

// Lote 13 (Famílias e Escolas, 29/11/2026): o plano pelo código mensal (só no cartão) e o de 6
// meses (compra avulsa de prazo fixo, só no Pix), irmãos pelo alternador.
describe('lote 13: o plano de 6 meses e o meio de pagamento da oferta', () => {
  const codeProduct = {
    id: '30000000-0000-4000-8000-000000000013',
    sku: 'plano-familia-codigo',
    name: 'Plano da família pelo código',
    audience: 'kids' as const,
    status: 'active' as const,
    kind: 'bundle' as const,
  }
  const monthly = offer(1, {
    slug: 'plano-familia-codigo-mensal',
    name: 'Plano da família pelo código, mensal',
    priceCents: 6990,
    product: codeProduct,
    guaranteeDays: 7,
    content: {
      maxProfiles: 2,
      paymentMethods: ['card'],
      altOffer: { slug: 'plano-familia-codigo-6-meses' },
    },
  })
  const sixMonths = offer(null, {
    slug: 'plano-familia-codigo-6-meses',
    name: 'Plano da família pelo código, 6 meses',
    priceCents: 39900,
    installmentsMax: null,
    accessDurationValue: 6,
    product: codeProduct,
    guaranteeDays: 7,
    content: {
      maxProfiles: 2,
      paymentMethods: ['pix'],
      altOffer: { slug: 'plano-familia-codigo-mensal' },
    },
  })
  const markup = (v: PurchaseView) =>
    renderToStaticMarkup(<PurchaseForm view={v} busy={false} onPay={async () => {}} />)

  test('os 6 meses: nome do plano, prazo sem renovação, só no Pix e nunca "null"', () => {
    const html = form(view(sixMonths))
    expect(html).not.toContain('null')
    expect(html).toContain('Aqui o pagamento é só no Pix, à vista.')
    expect(html).toContain('O acesso abre assim que o Pix cair')
    expect(html).toContain('Gerar o Pix')
    const summary = text(renderToStaticMarkup(<OrderSummary offer={sixMonths} method="pix" />))
    expect(summary).toContain('Acesso por 6 meses')
    expect(summary).toContain('Pagamento único, sem assinatura.')
    expect(summary).toContain('R$ 399')
    expect(summary).toContain('Até 2 perfis de criança na mesma conta')
    expect(summary).not.toMatch(/null|por mês|a cada (?:\d|null)|Renova/)
  })
  test('os 6 meses: o cartão fica desligado (o servidor também recusa)', () => {
    const html = markup(view(sixMonths))
    const card = html.match(/<button[^>]*>(?:(?!<\/button>).)*Cartão de crédito/)?.[0] ?? ''
    expect(card).toContain('disabled')
    const pix = html.match(/<button[^>]*>(?:(?!<\/button>).)*Pix<\/button>/)?.[0] ?? ''
    expect(pix).not.toContain('disabled=""')
    expect(pix).toContain('aria-checked="true"')
  })
  test('o mensal no cartão: o Pix desligado com a frase de sempre', () => {
    const html = form(view(monthly))
    expect(html).toContain('No plano mensal o pagamento é só no cartão')
    expect(html).toContain('Assinar por R$ 69,90 ao mês')
  })
  test('revisão: duas compras avulsas ligadas pelo alternador seguem sem a escolha de plano, como antes', () => {
    const first = offer(null, {
      slug: 'curso-6-meses',
      accessDurationValue: 6,
      content: { altOffer: { slug: 'curso-1-ano' } },
    })
    const second = offer(null, {
      slug: 'curso-1-ano',
      accessDurationValue: 12,
      content: { altOffer: { slug: 'curso-6-meses' } },
    })
    const html = form(view(first, { plans: [first, second] }))
    expect(html).not.toContain('Escolha o plano')
    const lifetime = offer(null, { accessMode: 'lifetime', accessDurationValue: null })
    expect(form(view(lifetime, { plans: [lifetime, first] }))).not.toContain('Escolha o plano')
  })
  test('escolha entre o mensal e os 6 meses: os 6 meses primeiro, com o prazo e o meio', () => {
    const html = form(view(monthly, { plans: [monthly, sixMonths] }))
    expect(html).toContain('Escolha o plano')
    expect(html.indexOf('6 meses')).toBeLessThan(html.indexOf('Mensal'))
    expect(html).toContain('R$ 399')
    expect(html).toContain('Acesso por 6 meses, sem renovação · só no Pix')
    expect(html).toContain('Renovação automática no cartão')
    expect(html).not.toContain('null')
    expect(html).not.toContain('Economize')
    expect(html).not.toContain('!')
    expect(html).not.toContain('—')
  })
})
