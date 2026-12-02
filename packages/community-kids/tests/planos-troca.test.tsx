import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { FamilyPlanOptionsView } from '@sistemazero/core/family-plan'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import {
  CHANGE_ID,
  CODE_MONTHLY_RENEWING,
  CODE_SIX_MONTHS,
  COMMUNITY_MONTHLY_RENEWING,
  enrollment,
  OFFERS,
  options,
  quote,
  SCHEDULED_CHANGE,
  SUB_EXTRA_1,
  subscriptionPlan,
} from './fixtures/family-plan-options'

/**
 * A tela Planos (B9) do lote 15 (contrato `docs/familias-e-escolas/contratos/lote-15-planos.md`,
 * seção 9.2, com o acerto 2 da revisão): os modos da cotação (`purchase`, `now`, `scheduled` pelos
 * motivos, `renew-early`, `not-allowed`), a janela do valor, o pedido guardado (mudar a escolha,
 * desistir, "Sua troca está pronta"), cancelar e o perfil extra. O funil e o BFF são falsos (o
 * `fetch`): aqui se confere o que a tela mostra e o que ela pede.
 */

// ⚠️ Espalhe o módulo inteiro e NÃO restaure no fim (a receita dos outros mocks de navegação do
// pacote: bun:test não isola module mocks por arquivo).
let refreshes = 0
const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({
    push: () => {},
    refresh: () => {
      refreshes++
    },
    replace: () => {},
    prefetch: () => {},
    back: () => {},
    forward: () => {},
  }),
}))

const { PlanosClient } = await import('../src/app/pais/conta/planos/planos-client')
const lib = await import('../src/lib/planos')

const page = () => (document.body.textContent ?? '').replace(/ /g, ' ')
const MAX = { code: 2, community: 2 }

type Call = { path: string; method: string; body: unknown }
const calls: Call[] = []
let answer: (call: Call) => { status: number; body: unknown } = () => ({ status: 503, body: {} })
const originalFetch = globalThis.fetch

beforeEach(() => {
  calls.length = 0
  refreshes = 0
  answer = () => ({ status: 503, body: {} })
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const path =
        typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url
      const call = {
        path,
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
      }
      calls.push(call)
      if (call.method === 'GET' && call.path === '/api/parents/learners?limit=100')
        return Response.json({ profiles: [], nextCursor: null })
      const { status, body } = answer(call)
      return new Response(JSON.stringify(body), {
        status,
        headers: { 'content-type': 'application/json' },
      })
    },
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

function show(view: FamilyPlanOptionsView | null, profileLimit: number | null = 2) {
  return render(
    <PlanosClient
      view={view}
      maxProfiles={MAX}
      enrollments={[enrollment()]}
      childNames={['Theo', 'Lia']}
      profileLimit={profileLimit}
    />,
  )
}
// O preço formatado leva o espaço fino (U+00A0) entre "R$" e o número: os nomes casam pelo `\s`.
const loose = (name: string) =>
  new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s')}$`)
const card = (name: string) => within(screen.getByRole('region', { name: loose(name) }))
// A moldura da área dos pais lê os filhos e as fotos: fora do que esta tela pede.
const SHELL_READS = new Set(['/api/profiles', '/api/parents/avatares'])
const actions = () =>
  calls.filter(
    (c) =>
      !(
        c.method === 'GET' &&
        (SHELL_READS.has(c.path) || c.path === '/api/parents/learners?limit=100')
      ),
  )
const commerceCall = () => calls.find((c) => c.path === '/api/commerce')?.body

describe('lote 15: os cartões e a compra comum', () => {
  test('sem plano: os preços do catálogo e "Assinar este plano" abre o mini checkout', async () => {
    show(
      options({
        current: { state: 'none' },
        targets: [
          quote({ offerSlug: OFFERS.codeMonthly.slug, mode: 'purchase', reason: null }),
          quote({ offerSlug: OFFERS.codeSixMonths.slug, mode: 'purchase', reason: null }),
          quote({ offerSlug: OFFERS.communityMonthly.slug, mode: 'purchase', reason: null }),
          quote({ offerSlug: OFFERS.communityAnnual.slug, mode: 'purchase', reason: null }),
        ],
      }),
    )
    expect(page()).toContain('Você paga um plano só.')
    expect(page()).toContain('R$ 69,90 por mês')
    expect(page()).toContain('Ou 6 meses por R$ 399, no Pix')
    expect(page()).toContain('O acompanhamento da Clínica Girassol')
    expect(page()).toContain('Ou R$ 970 por ano')
    fireEvent.click(card('Plano de R$ 97').getByRole('button', { name: 'Assinar este plano' }))
    const dialog = screen.getByRole('dialog', { name: 'Como você quer pagar?' })
    expect(
      within(dialog)
        .getAllByRole('button')
        .map((b) => b.querySelector('strong')?.textContent)
        .filter(Boolean),
    ).toEqual(['Mensal no cartão', 'Anual no cartão', 'Anual no Pix'])
    answer = () => ({ status: 503, body: { error: { code: 'X', message: 'fora' } } })
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: /Mensal no cartão/ }))
    })
    await waitFor(() => expect(commerceCall() !== undefined).toBe(true))
    expect(commerceCall()).toMatchObject({
      action: 'inspect',
      origin: { kind: 'family-plan', offerRef: OFFERS.communityMonthly.slug },
      place: 'pais-planos',
    })
  })
  test('sem a inscrição que dá o preço: o cartão do código não vende e oferece "Tenho um código"', () => {
    show(
      options({
        current: { state: 'none' },
        eligibility: { codePlan: 'no', institutions: [] },
        targets: [
          quote({ offerSlug: OFFERS.codeMonthly.slug, reason: 'not-eligible' }),
          quote({ offerSlug: OFFERS.communityMonthly.slug, mode: 'purchase', reason: null }),
        ],
      }),
    )
    const code = card('Plano pelo código')
    expect(
      code.queryByText('Para famílias de escolas e instituições parceiras, com o código delas.') !==
        null,
    ).toBe(true)
    expect(code.queryByRole('button', { name: 'Tenho um código' }) !== null).toBe(true)
    expect(code.queryByRole('button', { name: /Assinar/ }) === null).toBe(true)
  })
  test('a leitura falhou: só a frase, nada à venda', () => {
    show(null)
    expect(page()).toContain(lib.FAMILY_PLAN_READ_FAILED)
    expect(screen.queryByRole('button', { name: /Assinar|Passar/ }) === null).toBe(true)
  })
})

describe('lote 15: a troca na hora (subir de plano)', () => {
  const upgrade = () =>
    options({
      current: CODE_MONTHLY_RENEWING,
      targets: [
        quote({ offerSlug: OFFERS.codeMonthly.slug, reason: 'same-plan' }),
        quote({
          offerSlug: OFFERS.codeSixMonths.slug,
          mode: 'scheduled',
          reason: 'pix-target',
          availableOn: '2099-10-03',
        }),
        quote({
          offerSlug: OFFERS.communityMonthly.slug,
          mode: 'now',
          reason: 'upgrade',
          priceCents: 9700,
          creditCents: 6990,
          firstChargeCents: 2710,
          recurringFrom: '2099-10-03',
        }),
        quote({
          offerSlug: OFFERS.communityAnnual.slug,
          mode: 'now',
          reason: 'upgrade',
          priceCents: 97000,
          creditCents: 6990,
          firstChargeCents: 90010,
          recurringFrom: '2100-09-03',
        }),
      ],
    })
  test('a janela do valor: hoje a diferença, depois o preço cheio, e o pagamento na origem da troca', async () => {
    show(upgrade())
    expect(card('Plano pelo código').queryByText('O seu plano') !== null).toBe(true)
    fireEvent.click(card('Plano de R$ 97').getByRole('button', { name: 'Passar para este plano' }))
    const choices = screen.getByRole('dialog', { name: 'Como você quer pagar?' })
    // A anual no cartão é a troca na hora; a anual no Pix (cotada pela tela) vira pedido guardado.
    expect(within(choices).queryByRole('button', { name: /Anual no cartão/ }) !== null).toBe(true)
    expect(within(choices).queryByRole('button', { name: /Anual no Pix/ }) !== null).toBe(true)
    fireEvent.click(within(choices).getByRole('button', { name: /Mensal no cartão/ }))
    const window = screen.getByRole('dialog', {
      name: loose('Se você passar para o plano de R$ 97'),
    })
    const text = (window.textContent ?? '').replace(/ /g, ' ')
    expect(text).toContain(
      'Hoje você paga R$ 27,10, que é o preço do plano novo menos o que ainda falta do mês que você já pagou. A partir de 3 de outubro de 2099, R$ 97 por mês.',
    )
    expect(text).toContain(
      'Você digita o cartão de novo. Por segurança, o Sistema Zero não guarda o número.',
    )
    expect(text).toContain(
      'A assinatura de hoje é cancelada assim que o pagamento novo for confirmado.',
    )
    await act(async () => {
      fireEvent.click(within(window).getByRole('button', { name: 'Continuar para o pagamento' }))
    })
    await waitFor(() => expect(commerceCall() !== undefined).toBe(true))
    expect(commerceCall()).toMatchObject({
      action: 'inspect',
      origin: { kind: 'family-plan', offerRef: OFFERS.communityMonthly.slug },
      place: 'pais-planos',
    })
    expect(calls.some((c) => c.path === '/api/parents/planos/troca')).toBe(false)
  })
  test('voltar a assinar a mensal cancelada: os dias pagos descontados', async () => {
    const canceled = subscriptionPlan('code', { renewing: false })
    show(
      options({
        current: canceled,
        targets: [
          quote({
            offerSlug: OFFERS.codeMonthly.slug,
            mode: 'now',
            reason: 'reactivate',
            priceCents: 6990,
            creditCents: 3495,
            firstChargeCents: 3495,
            recurringFrom: '2099-11-03',
          }),
        ],
      }),
    )
    fireEvent.click(card('Plano pelo código').getByRole('button', { name: 'Voltar a assinar' }))
    const window = screen.getByRole('dialog', { name: 'Voltar a assinar o plano pelo código' })
    expect((window.textContent ?? '').replace(/ /g, ' ')).toContain(
      'Hoje você paga R$ 34,95, descontados os dias que ainda faltam do período já pago. A partir de 3 de novembro de 2099, R$ 69,90 por mês.',
    )
  })
})

describe('lote 15: o pedido guardado (acerto 2: tudo com todas as letras)', () => {
  const downgrade = () =>
    options({
      current: COMMUNITY_MONTHLY_RENEWING,
      targets: [
        quote({
          offerSlug: OFFERS.codeMonthly.slug,
          mode: 'scheduled',
          reason: 'downgrade',
          availableOn: '2099-10-03',
        }),
        quote({
          offerSlug: OFFERS.codeSixMonths.slug,
          mode: 'scheduled',
          reason: 'downgrade',
          availableOn: '2099-10-03',
        }),
        quote({ offerSlug: OFFERS.communityMonthly.slug, reason: 'same-plan' }),
      ],
    })
  test('descer de plano com a assinatura renovando: para a renovação agora e o acesso termina sem assinar', async () => {
    show(downgrade())
    fireEvent.click(
      card('Plano pelo código').getByRole('button', { name: 'Passar para este plano' }),
    )
    fireEvent.click(screen.getByRole('button', { name: /Mensal no cartão/ }))
    const window = screen.getByRole('dialog', { name: 'Se você passar para o plano pelo código' })
    const text = (window.textContent ?? '').replace(/ /g, ' ')
    for (const phrase of [
      'Ao guardar o pedido, a assinatura de hoje deixa de renovar agora.',
      'Seu plano atual vale até 3 de outubro de 2099, e a troca acontece nesse dia.',
      'Em 3 de outubro de 2099, mandamos por e-mail o link para assinar o plano pelo código, e ele também aparece aqui.',
      'Quem passa para um plano menor troca no fim do período pago, e o plano de hoje vale até lá.',
      'Se você não assinar, o acesso termina em 3 de outubro de 2099.',
      'Se desistir do pedido depois, a assinatura de antes não volta: você assina de novo quando quiser.',
    ])
      expect(text).toContain(phrase)
    expect(within(window).queryByRole('button', { name: 'Confirmar' }) === null).toBe(true)
    answer = (call) =>
      call.path === '/api/parents/planos/troca'
        ? { status: 200, body: { change: SCHEDULED_CHANGE } }
        : { status: 503, body: {} }
    await act(async () => {
      fireEvent.click(
        within(window).getByRole('button', { name: 'Guardar o pedido e parar a renovação' }),
      )
    })
    await waitFor(() => expect(refreshes).toBe(1))
    expect(actions()).toEqual([
      {
        path: '/api/parents/planos/troca',
        method: 'POST',
        body: { op: 'schedule', toOfferSlug: OFFERS.codeMonthly.slug },
      },
    ])
  })
  test('o funil recusa: a frase dele fica na janela', async () => {
    show(downgrade())
    fireEvent.click(
      card('Plano pelo código').getByRole('button', { name: 'Passar para este plano' }),
    )
    fireEvent.click(screen.getByRole('button', { name: /Mensal no cartão/ }))
    answer = () => ({
      status: 409,
      body: {
        error: {
          code: 'PLAN_CHANGE_OPEN',
          message:
            'Você já tem uma troca guardada. Mude a escolha ou desista dela antes de pedir outra.',
        },
      },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Guardar o pedido e parar a renovação' }))
    })
    await waitFor(() =>
      expect(
        screen.queryByText(
          'Você já tem uma troca guardada. Mude a escolha ou desista dela antes de pedir outra.',
        ) !== null,
      ).toBe(true),
    )
    // Já há um pedido aberto: a tela relê para mostrar a faixa dele.
    expect(refreshes).toBe(1)
  })
  test('plano pago adiantado: sem devolução depois da garantia, e o botão só guarda', () => {
    show(
      options({
        current: CODE_SIX_MONTHS,
        targets: [
          quote({
            offerSlug: OFFERS.communityMonthly.slug,
            mode: 'scheduled',
            reason: 'prepaid',
            availableOn: '2099-03-03',
          }),
          quote({
            offerSlug: OFFERS.codeSixMonths.slug,
            reason: 'not-yet',
            availableOn: '2099-02-01',
          }),
        ],
      }),
    )
    fireEvent.click(card('Plano de R$ 97').getByRole('button', { name: 'Passar para este plano' }))
    fireEvent.click(screen.getByRole('button', { name: /Mensal no cartão/ }))
    const window = screen.getByRole('dialog', {
      name: loose('Se você passar para o plano de R$ 97'),
    })
    expect(window.textContent ?? '').toContain(
      'Seu plano foi pago até 3 de março de 2099, sem devolução depois dos 7 dias.',
    )
    expect(window.textContent ?? '').toContain(
      'Se você não assinar, o acesso termina em 3 de março de 2099.',
    )
    expect(within(window).queryByRole('button', { name: 'Guardar o pedido' }) !== null).toBe(true)
  })
  test('a faixa do pedido: mudar a escolha e desistir (que não religa a assinatura de antes)', async () => {
    show(
      options({
        current: subscriptionPlan('community', { renewing: false }),
        openChange: { ...SCHEDULED_CHANGE, availableOn: '2099-10-03' },
        targets: [
          quote({
            offerSlug: OFFERS.codeMonthly.slug,
            mode: 'scheduled',
            reason: 'downgrade',
            availableOn: '2099-10-03',
          }),
          quote({
            offerSlug: OFFERS.codeSixMonths.slug,
            mode: 'scheduled',
            reason: 'downgrade',
            availableOn: '2099-10-03',
          }),
        ],
      }),
    )
    expect(page()).toContain(
      'Troca guardada. Em 3 de outubro de 2099, mandamos o link para assinar o plano pelo código.',
    )
    // Com o pedido aberto, os cartões não vendem nada (a faixa é o caminho).
    expect(
      screen.queryByRole('button', { name: /Passar para este plano|Voltar a assinar/ }) === null,
    ).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Mudar a escolha' }))
    const retarget = screen.getByRole('dialog', { name: 'Mudar a escolha' })
    answer = () => ({ status: 200, body: { change: SCHEDULED_CHANGE } })
    await act(async () => {
      fireEvent.click(within(retarget).getByRole('button', { name: /Plano pelo código, 6 meses/ }))
    })
    await waitFor(() => expect(refreshes).toBe(1))
    expect(actions().at(-1)).toEqual({
      path: '/api/parents/planos/troca',
      method: 'POST',
      body: { op: 'retarget', changeId: CHANGE_ID, toOfferSlug: OFFERS.codeSixMonths.slug },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Desistir da troca' }))
    const desist = screen.getByRole('dialog', { name: 'Desistir da troca?' })
    expect(desist.textContent ?? '').toContain(
      'A assinatura de antes já não renova. Seu plano termina em',
    )
    await act(async () => {
      fireEvent.click(within(desist).getByRole('button', { name: 'Desistir' }))
    })
    await waitFor(() => expect(refreshes).toBe(2))
    expect(actions().at(-1)).toEqual({
      path: '/api/parents/planos/troca',
      method: 'POST',
      body: { op: 'cancel', changeId: CHANGE_ID },
    })
  })
  test('"Sua troca está pronta": "Assinar agora" abre a compra do pedido, com o changeId', async () => {
    show(
      options({
        current: { state: 'none' },
        openChange: { ...SCHEDULED_CHANGE, availableOn: '2020-01-01' },
      }),
    )
    expect(page()).toContain('Sua troca está pronta. Assine o plano pelo código para continuar.')
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Assinar agora' }))
    })
    await waitFor(() => expect(commerceCall() !== undefined).toBe(true))
    expect(commerceCall()).toMatchObject({
      origin: { kind: 'family-plan', offerRef: OFFERS.codeMonthly.slug, changeId: CHANGE_ID },
      place: 'pais-planos',
    })
  })
  test('não deu para parar a renovação de hoje (502): a frase do funil fica e a tela relê', async () => {
    const failed =
      'Não conseguimos parar a renovação do plano atual agora. Nada mudou: tente de novo em instantes ou fale com o Atendimento.'
    show(downgrade())
    fireEvent.click(
      card('Plano pelo código').getByRole('button', { name: 'Passar para este plano' }),
    )
    fireEvent.click(screen.getByRole('button', { name: /Mensal no cartão/ }))
    const window = screen.getByRole('dialog', { name: 'Se você passar para o plano pelo código' })
    answer = (call) =>
      call.path === '/api/parents/planos/troca'
        ? {
            status: 424,
            body: {
              error: {
                code: 'PLAN_CHANGE_CANCEL_FAILED',
                message: failed,
                details: { changeId: CHANGE_ID },
              },
            },
          }
        : { status: 503, body: {} }
    await act(async () => {
      fireEvent.click(
        within(window).getByRole('button', { name: 'Guardar o pedido e parar a renovação' }),
      )
    })
    // O pedido foi fechado pelo funil: a tela relê e a frase do servidor fica na janela.
    await waitFor(() => expect(refreshes).toBe(1))
    expect(within(window).queryByRole('alert')?.textContent).toBe(failed)
  })
  test('"Assinar agora" com a assinatura antiga ainda parando: o painel mostra a frase do funil', async () => {
    const busy =
      'Há uma cobrança ou alteração da sua assinatura em andamento. Tente de novo em alguns minutos.'
    show(
      options({
        current: { state: 'none' },
        openChange: { ...SCHEDULED_CHANGE, availableOn: '2020-01-01' },
      }),
    )
    answer = (call) =>
      call.path === '/api/commerce'
        ? { status: 409, body: { error: { code: 'PLAN_CHANGE_BUSY', message: busy } } }
        : { status: 503, body: {} }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Assinar agora' }))
    })
    await waitFor(() => expect(screen.queryByText(busy) !== null).toBe(true))
    expect(commerceCall()).toMatchObject({
      origin: { kind: 'family-plan', offerRef: OFFERS.codeMonthly.slug, changeId: CHANGE_ID },
    })
    // A espera é de minutos: nada a reler agora, a família tenta de novo depois.
    expect(refreshes).toBe(0)
  })
})

describe('lote 15: renovar os 6 meses e o que não pode', () => {
  test('nos últimos 30 dias: "Renovar por mais 6 meses" e o período novo no fim do atual', async () => {
    show(
      options({
        current: CODE_SIX_MONTHS,
        targets: [
          quote({
            offerSlug: OFFERS.codeSixMonths.slug,
            mode: 'renew-early',
            reason: null,
            startsOn: '2099-03-03',
          }),
        ],
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Renovar por mais 6 meses' }))
    const window = screen.getByRole('dialog', { name: 'Renovar por mais 6 meses' })
    expect((window.textContent ?? '').replace(/ /g, ' ')).toContain(
      'R$ 399, no Pix. O período novo começa em 3 de março de 2099, quando termina o de agora. Nenhum dia pago se perde.',
    )
    await act(async () => {
      fireEvent.click(within(window).getByRole('button', { name: 'Continuar para o pagamento' }))
    })
    await waitFor(() => expect(commerceCall() !== undefined).toBe(true))
    expect(commerceCall()).toMatchObject({
      origin: { kind: 'family-plan', offerRef: OFFERS.codeSixMonths.slug },
    })
  })
  test('antes da janela: quando a renovação abre', () => {
    show(
      options({
        current: CODE_SIX_MONTHS,
        targets: [
          quote({
            offerSlug: OFFERS.codeSixMonths.slug,
            reason: 'not-yet',
            availableOn: '2027-02-01',
          }),
        ],
      }),
    )
    expect(page()).toContain('A renovação abre em 1 de fevereiro de 2027.')
    expect(screen.queryByRole('button', { name: 'Renovar por mais 6 meses' }) === null).toBe(true)
  })
  test('cobrança em andamento e plano liberado pela equipe: a frase, sem botão', () => {
    show(
      options({
        current: { state: 'none' },
        targets: [
          quote({ offerSlug: OFFERS.communityMonthly.slug, reason: 'busy' }),
          quote({ offerSlug: OFFERS.codeMonthly.slug, reason: 'busy' }),
        ],
      }),
    )
    expect(page()).toContain(
      'Há uma cobrança ou alteração da sua assinatura em andamento. Tente de novo em alguns minutos.',
    )
    cleanup()
    show(options({ current: { state: 'manual', sku: 'comunidade-dos-criadores' } }))
    expect(page()).toContain(lib.MANUAL_PLAN_MESSAGE)
  })
  test('plano pago adiantado: "Cancelar o plano" diz que não há nada a cancelar e a garantia', () => {
    show(
      options({
        current: {
          ...CODE_SIX_MONTHS,
          billing: { kind: 'one-time', purchasedAt: new Date().toISOString() },
        },
      }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar o plano' }))
    const dialog = screen.getByRole('dialog', { name: 'Cancelar o plano?' })
    expect(dialog.textContent ?? '').toContain('e não renova sozinho: não há nada a cancelar.')
    expect(dialog.textContent ?? '').toContain(
      'Nos primeiros 7 dias, devolvemos o valor inteiro: fale com o Atendimento.',
    )
    expect(within(dialog).queryByRole('button', { name: 'Cancelar o plano' }) === null).toBe(true)
  })
})

describe('lote 15: o perfil extra', () => {
  test('incluir mais uma criança: a vaga do plan-options vai ao mini checkout', async () => {
    show(options({ extraProfiles: { ...options().extraProfiles, active: 1, nextSlot: 2 } }))
    expect(page()).toContain(
      'Tem mais de 2 filhos? Cada criança a mais entra com um perfil extra, por R$ 39,90 por mês.',
    )
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Incluir mais uma criança' }))
    })
    await waitFor(() => expect(commerceCall() !== undefined).toBe(true))
    expect(commerceCall()).toMatchObject({
      origin: { kind: 'extra-profile', slot: 2 },
      place: 'pais-planos',
    })
  })
  test('sem plano e no limite: o recado, sem o botão', () => {
    show(
      options({
        current: { state: 'none' },
        extraProfiles: {
          ...options().extraProfiles,
          canBuy: false,
          nextSlot: null,
          reason: 'no-plan',
        },
      }),
    )
    expect(page()).toContain(
      'O perfil extra soma uma criança ao plano da família. Assine um plano primeiro.',
    )
    expect(screen.queryByRole('button', { name: 'Incluir mais uma criança' }) === null).toBe(true)
    cleanup()
    show(
      options({
        extraProfiles: {
          ...options().extraProfiles,
          active: 3,
          canBuy: false,
          nextSlot: null,
          reason: 'limit',
        },
      }),
    )
    expect(
      screen
        .getByRole('link', { name: 'Para mais crianças, fale com o Atendimento.' })
        .getAttribute('href'),
    ).toBe('/pais/ajuda/atendimento')
  })
  test('cancelar um perfil extra: a janela diz até quando vale e o teto depois', async () => {
    show(
      options({
        extraProfiles: {
          ...options().extraProfiles,
          active: 1,
          nextSlot: 2,
          subscriptions: [
            { subscriptionId: SUB_EXTRA_1, renewing: true, paidUntil: '2099-10-01T15:00:00.000Z' },
          ],
        },
      }),
      3,
    )
    expect(page()).toContain(
      'Perfil extra · R$ 39,90 por mês · próxima cobrança em 1 de outubro de 2099',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar este perfil extra' }))
    const dialog = screen.getByRole('dialog', { name: 'Cancelar este perfil extra?' })
    expect(dialog.textContent ?? '').toContain(
      'Você não é cobrado de novo, e este perfil extra vale até 1 de outubro de 2099. Depois disso, a conta passa a criar até 2 perfis. Nenhum perfil é apagado.',
    )
    answer = () => ({ status: 200, body: { id: SUB_EXTRA_1, status: 'CANCELED' } })
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar este perfil extra' }))
    })
    await waitFor(() => expect(refreshes).toBe(1))
    expect(actions()).toEqual([
      { path: `/api/payments/my/subscriptions/${SUB_EXTRA_1}`, method: 'DELETE', body: undefined },
    ])
  })
})

describe('lote 15: a anual no Pix e as recusas do funil', () => {
  const upgradeWithAnnualNow = () =>
    options({
      current: CODE_MONTHLY_RENEWING,
      targets: [
        quote({ offerSlug: OFFERS.codeMonthly.slug, reason: 'same-plan' }),
        quote({
          offerSlug: OFFERS.communityAnnual.slug,
          mode: 'now',
          reason: 'upgrade',
          priceCents: 97000,
          creditCents: 6990,
          firstChargeCents: 90010,
          recurringFrom: '2027-09-03',
        }),
      ],
    })
  test('C-M renovando: a anual no cartão é na hora e a no Pix (cotada pelo core) guarda o pedido', async () => {
    const view = upgradeWithAnnualNow()
    // A cotação do Pix sai do core, no relógio da leitura (`checkedAt`).
    expect(lib.annualPixQuote(view)).toMatchObject({
      offerSlug: OFFERS.communityAnnual.slug,
      mode: 'scheduled',
      reason: 'pix-target',
      availableOn: '2026-10-03',
    })
    show(view)
    fireEvent.click(card('Plano de R$ 97').getByRole('button', { name: 'Passar para este plano' }))
    const choices = screen.getByRole('dialog', { name: 'Como você quer pagar?' })
    expect(within(choices).queryByRole('button', { name: /Anual no cartão/ }) !== null).toBe(true)
    fireEvent.click(within(choices).getByRole('button', { name: /Anual no Pix/ }))
    const window = screen.getByRole('dialog', {
      name: loose('Se você passar para o plano de R$ 97'),
    })
    const text = (window.textContent ?? '').replace(/ /g, ' ')
    expect(text).toContain('Ao guardar o pedido, a assinatura de hoje deixa de renovar agora.')
    expect(text).toMatch(/Se você não assinar, o acesso termina em 3 de outubro/)
    answer = (call) =>
      call.path === '/api/parents/planos/troca'
        ? {
            status: 200,
            body: { change: { ...SCHEDULED_CHANGE, toSku: 'comunidade-dos-criadores' } },
          }
        : { status: 503, body: {} }
    await act(async () => {
      fireEvent.click(
        within(window).getByRole('button', { name: 'Guardar o pedido e parar a renovação' }),
      )
    })
    await waitFor(() => expect(refreshes).toBe(1))
    expect(actions()).toEqual([
      {
        path: '/api/parents/planos/troca',
        method: 'POST',
        body: { op: 'schedule', toOfferSlug: OFFERS.communityAnnual.slug },
      },
    ])
  })
  test('serviço fora do ar (503): a frase do servidor na janela, sem reler a tela', async () => {
    show(upgradeWithAnnualNow())
    fireEvent.click(card('Plano de R$ 97').getByRole('button', { name: 'Passar para este plano' }))
    fireEvent.click(screen.getByRole('button', { name: /Anual no Pix/ }))
    answer = () => ({
      status: 503,
      body: {
        error: {
          code: 'PAYMENTS_UNAVAILABLE',
          message:
            'Não conseguimos conferir os planos da sua conta agora. Tente de novo em instantes.',
        },
      },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Guardar o pedido e parar a renovação' }))
    })
    await waitFor(() =>
      expect(
        screen.queryByText(
          'Não conseguimos conferir os planos da sua conta agora. Tente de novo em instantes.',
        ) !== null,
      ).toBe(true),
    )
    expect(refreshes).toBe(0)
  })
  test('a cotação mudou (PLAN_CHANGE_NOT_ALLOWED com details.mode): a frase fica e a tela relê', async () => {
    show(upgradeWithAnnualNow())
    fireEvent.click(card('Plano de R$ 97').getByRole('button', { name: 'Passar para este plano' }))
    fireEvent.click(screen.getByRole('button', { name: /Anual no Pix/ }))
    answer = () => ({
      status: 409,
      body: {
        error: {
          code: 'PLAN_CHANGE_NOT_ALLOWED',
          message: 'Esta troca é feita na hora, pelo pagamento na tela Planos.',
          details: { reason: 'upgrade', mode: 'now' },
        },
      },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Guardar o pedido e parar a renovação' }))
    })
    await waitFor(() => expect(refreshes).toBe(1))
    expect(
      screen.queryByText('Esta troca é feita na hora, pelo pagamento na tela Planos.') !== null,
    ).toBe(true)
  })
  test('a vaga do perfil extra já foi comprada: a janela fecha, a tela relê e oferece a vaga certa', async () => {
    show(options({ extraProfiles: { ...options().extraProfiles, active: 1, nextSlot: 2 } }))
    answer = (call) =>
      call.path === '/api/commerce'
        ? {
            status: 409,
            body: {
              error: {
                code: 'EXTRA_PROFILE_SLOT_TAKEN',
                message: 'Este perfil extra já foi incluído. Confira em Conta.',
                details: { nextSlot: 3 },
              },
            },
          }
        : { status: 503, body: {} }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Incluir mais uma criança' }))
    })
    await waitFor(() => expect(refreshes).toBe(1))
    expect(commerceCall()).toMatchObject({ origin: { kind: 'extra-profile', slot: 2 } })
    expect(screen.queryByRole('dialog', { name: 'Incluir mais uma criança' }) === null).toBe(true)
    expect(
      screen.queryByText('Este perfil extra já foi incluído. Confira em Conta.') !== null,
    ).toBe(true)
    calls.length = 0
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Incluir mais uma criança' }))
    })
    await waitFor(() => expect(commerceCall() !== undefined).toBe(true))
    expect(commerceCall()).toMatchObject({ origin: { kind: 'extra-profile', slot: 3 } })
  })
})
