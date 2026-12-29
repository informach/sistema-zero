import { describe, expect, test } from 'bun:test'
import type { GatewayResult } from '../../src/lib/gateway-client'
import {
  commerceClaimKey,
  FAMILY_PLAN_CLAIM_KEY,
  otherFamilyPlanInAccess,
  resolveAccessOfferSkus,
} from '../../src/server/member-commerce-plan-group'

// Lote 13 (Famílias e Escolas): a chave da trava da compra da conta.
describe('commerceClaimKey', () => {
  test('os dois planos da família dividem a chave do grupo', () => {
    expect(commerceClaimKey({ id: 'a', sku: 'plano-familia-codigo' })).toBe(FAMILY_PLAN_CLAIM_KEY)
    expect(commerceClaimKey({ id: 'b', sku: 'comunidade-dos-criadores' })).toBe(
      FAMILY_PLAN_CLAIM_KEY,
    )
  })

  test('o resto segue com o próprio produto: perfil extra, Comunidade adulta, curso, ferramenta', () => {
    for (const sku of [
      'perfil-extra',
      'comunidade-dos-criadores-adulto',
      'cade-todo-mundo',
      'pinta',
    ])
      expect(commerceClaimKey({ id: `id-${sku}`, sku })).toBe(`id-${sku}`)
  })

  test('a chave do grupo é um uuid (a coluna product_id é uuid)', () => {
    expect(FAMILY_PLAN_CLAIM_KEY).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    )
  })
})

// Revisão do lote 13: as ofertas são lidas ANTES da trava, em paralelo e com prazo; dentro dela,
// só o mapa pronto decide, e o MESMO plano nunca conta como "o outro".
describe('resolveAccessOfferSkus', () => {
  const offerOf = (sku: string): GatewayResult => ({ status: 200, body: { product: { sku } } })
  function gateway(
    items: unknown[],
    answers: Record<string, GatewayResult | (() => Promise<GatewayResult>)>,
    accessStatus = 200,
  ) {
    const asked: string[] = []
    let inFlight = 0
    let maxInFlight = 0
    return {
      asked,
      maxInFlight: () => maxInFlight,
      getCommerceAccess: async () => ({ status: accessStatus, body: { items } }),
      getOffer: async (ref: string) => {
        asked.push(ref)
        inFlight++
        maxInFlight = Math.max(maxInFlight, inFlight)
        try {
          await Promise.resolve()
          const answer = answers[ref]
          if (typeof answer === 'function') return await answer()
          return answer ?? { status: 404, body: null }
        } finally {
          inFlight--
        }
      },
    }
  }

  test('lê cada oferta uma vez, em paralelo; presente e matrícula sem oferta não são lidos', async () => {
    const gw = gateway(
      [
        { offerId: 'plano', kind: 'paid' },
        { offerId: 'plano', kind: 'manual' },
        { offerId: 'curso', kind: 'paid' },
        { offerId: 'presente', kind: 'gift' },
        { offerId: null, kind: 'paid' },
        { offerId: 'sumiu', kind: 'paid' },
      ],
      { plano: offerOf('plano-familia-codigo'), curso: offerOf('cade-todo-mundo') },
    )
    const read = await resolveAccessOfferSkus(gw, 'conta')
    expect(read && Object.fromEntries(read.skus)).toEqual({
      plano: 'plano-familia-codigo',
      curso: 'cade-todo-mundo',
      sumiu: null,
    })
    // Lote 14: os itens lidos vão junto (o plano da família ativo sai deles e do mapa).
    expect(read?.items).toHaveLength(6)
    expect(read?.items[3]).toEqual({ offerId: 'presente', kind: 'gift' })
    expect([...gw.asked].sort()).toEqual(['curso', 'plano', 'sumiu'])
    expect(gw.maxInFlight()).toBe(3)
  })

  test('o members ou uma oferta sem resposta dão null (nunca um mapa pela metade)', async () => {
    expect(await resolveAccessOfferSkus(gateway([], {}, 503), 'conta')).toBeNull()
    const gw = gateway(
      [
        { offerId: 'plano', kind: 'paid' },
        { offerId: 'fora', kind: 'paid' },
      ],
      { plano: offerOf('plano-familia-codigo'), fora: { status: 503, body: null } },
    )
    expect(await resolveAccessOfferSkus(gw, 'conta')).toBeNull()
  })

  test('o prazo TOTAL corta o catálogo lento: null, sem esperar a resposta', async () => {
    const slow = () =>
      new Promise<GatewayResult>((resolve) =>
        setTimeout(() => resolve(offerOf('plano-familia-codigo')), 400),
      )
    const gw = gateway([{ offerId: 'lenta', kind: 'paid' }], { lenta: slow })
    const started = Date.now()
    expect(await resolveAccessOfferSkus(gw, 'conta', 30)).toBeNull()
    expect(Date.now() - started).toBeLessThan(300)
  })
})

describe('otherFamilyPlanInAccess', () => {
  const skus = new Map<string, string | null>([
    ['codigo-6-meses', 'plano-familia-codigo'],
    ['comunidade-anual', 'comunidade-dos-criadores'],
    ['curso', 'cade-todo-mundo'],
    ['sumiu', null],
  ])
  const paid = (offerId: string) => ({ offerId, kind: 'paid' })

  test('o OUTRO plano do grupo conta; o mesmo plano não (comprar o período seguinte segue a regra de antes)', () => {
    expect(otherFamilyPlanInAccess([paid('comunidade-anual')], skus, 'plano-familia-codigo')).toBe(
      true,
    )
    expect(
      otherFamilyPlanInAccess([paid('codigo-6-meses')], skus, 'comunidade-dos-criadores'),
    ).toBe(true)
    expect(otherFamilyPlanInAccess([paid('codigo-6-meses')], skus, 'plano-familia-codigo')).toBe(
      false,
    )
    expect(
      otherFamilyPlanInAccess([paid('comunidade-anual')], skus, 'comunidade-dos-criadores'),
    ).toBe(false)
  })

  test('presente, curso, oferta que o catálogo não tem e produto fora do grupo não contam', () => {
    expect(
      otherFamilyPlanInAccess(
        [{ offerId: 'comunidade-anual', kind: 'gift' }, paid('curso'), paid('sumiu')],
        skus,
        'plano-familia-codigo',
      ),
    ).toBe(false)
    expect(otherFamilyPlanInAccess([paid('comunidade-anual')], skus, 'perfil-extra')).toBe(false)
  })

  test('lote 16: a cortesia não é o outro plano (a régua do core decide a compra)', () => {
    const courtesy = { offerId: 'codigo-6-meses', kind: 'manual', origin: 'institution-courtesy' }
    expect(otherFamilyPlanInAccess([courtesy], skus, 'comunidade-dos-criadores')).toBe(false)
    expect(otherFamilyPlanInAccess([courtesy], skus, 'plano-familia-codigo')).toBe(false)
    // Sem a origem (o members anterior), a mesma linha conta como o outro plano.
    const { origin: _, ...semOrigem } = courtesy
    expect(otherFamilyPlanInAccess([semOrigem], skus, 'comunidade-dos-criadores')).toBe(true)
    // A cortesia junto de um plano pago de verdade: o pago segue contando.
    expect(
      otherFamilyPlanInAccess([courtesy, paid('codigo-6-meses')], skus, 'comunidade-dos-criadores'),
    ).toBe(true)
  })

  test('sem a leitura, ou com uma oferta que não foi lida, não dá para saber (null)', () => {
    expect(otherFamilyPlanInAccess([paid('comunidade-anual')], null, 'plano-familia-codigo')).toBe(
      null,
    )
    expect(otherFamilyPlanInAccess([paid('nova')], skus, 'plano-familia-codigo')).toBe(null)
    // Sem matrícula que conte, não há o que saber.
    expect(otherFamilyPlanInAccess([], null, 'plano-familia-codigo')).toBe(false)
    // Um outro plano já lido decide, mesmo com outra oferta desconhecida.
    expect(
      otherFamilyPlanInAccess(
        [paid('nova'), paid('comunidade-anual')],
        skus,
        'plano-familia-codigo',
      ),
    ).toBe(true)
  })
})
