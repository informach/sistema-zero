import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import type {
  InstitutionCodePublicView,
  InstitutionEnrollmentView,
} from '@sistemazero/core/institutions'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { CODE_SIX_MONTHS, OFFERS, options, subscriptionPlan } from './fixtures/family-plan-options'

/**
 * A inscrição pelo código no Kids (Famílias e Escolas, lote 14; contrato
 * `docs/familias-e-escolas/contratos/lote-14-codigo.md`, seções 2 e 7.4 a 7.5): do código à janela
 * do mini checkout, com o gateway falso no `fetch`.
 */

// ⚠️ Espalhe o módulo inteiro e NÃO restaure no fim (a receita dos outros mocks de navegação do
// pacote: bun:test não isola module mocks por arquivo).
const pushes: string[] = []
let refreshes = 0
const nav = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nav,
  useRouter: () => ({
    push: (href: string) => {
      pushes.push(href)
    },
    refresh: () => {
      refreshes++
    },
    replace: () => {},
    prefetch: () => {},
    back: () => {},
    forward: () => {},
  }),
}))

const lib = await import('../src/lib/codigo-inscricao')
const { canBuyExtraProfileNow } = await import('../src/lib/planos')
const { InscricaoClient } = await import('../src/app/pais/codigo/[codigo]/inscricao-client')
const { CodigoPublico } = await import('../src/app/(auth)/codigo/[codigo]/codigo-publico')

const text = (value: string) => value.replace(/ /g, ' ')
const ENROLLMENT_ID = '70000000-0000-4000-8000-000000000014'

const product = {
  id: '50000000-0000-4000-8000-000000000014',
  audience: 'kids' as const,
  sku: 'plano-familia-codigo',
  name: 'Plano da família pelo código',
  status: 'active',
}
const monthly: CommerceCatalogOffer = {
  id: '40000000-0000-4000-8000-000000000014',
  slug: 'plano-familia-codigo-mensal',
  name: 'Plano da família pelo código · Assinatura mensal',
  status: 'active',
  isAvailable: true,
  priceCents: 6990,
  pricingMode: 'subscription',
  billingIntervalMonths: 1,
  installmentsMax: null,
  accessMode: 'billing_cycle',
  accessDurationValue: null,
  accessDurationUnit: null,
  guaranteeDays: 7,
  product,
  content: {
    maxProfiles: 2,
    paymentMethods: ['card'],
    altOffer: { slug: 'plano-familia-codigo-6-meses' },
  },
  includes: [],
}
const sixMonths: CommerceCatalogOffer = {
  ...monthly,
  id: '40000000-0000-4000-8000-000000000016',
  slug: 'plano-familia-codigo-6-meses',
  name: 'Plano da família pelo código · 6 meses',
  priceCents: 39900,
  pricingMode: 'one_time',
  billingIntervalMonths: null,
  accessMode: 'fixed',
  accessDurationValue: 6,
  accessDurationUnit: 'months',
  content: {
    maxProfiles: 2,
    paymentMethods: ['pix'],
    altOffer: { slug: 'plano-familia-codigo-mensal' },
  },
}
const community: CommerceCatalogOffer = {
  ...monthly,
  slug: 'comunidade-dos-criadores-mensal',
  priceCents: 9700,
  product: { ...product, sku: 'comunidade-dos-criadores', name: 'Comunidade dos Criadores' },
}
const prices = lib.codePlanPrices({ monthly, sixMonths })

const clinic: InstitutionCodePublicView = {
  kind: 'instituicao',
  code: 'GIRASSOL-CRIAR',
  institutionName: 'Clínica Girassol',
  institutionKind: 'clinica',
  state: 'disponivel',
}

function enrollment(over: Partial<InstitutionEnrollmentView> = {}): InstitutionEnrollmentView {
  return {
    id: ENROLLMENT_ID,
    code: 'GIRASSOL-CRIAR',
    institutionName: 'Clínica Girassol',
    institutionKind: 'clinica',
    status: 'aguardando_pagamento',
    payable: true,
    institutionSellsCodePlan: true,
    child: { profileId: null, name: 'Theo Lima' },
    grade: null,
    professionalName: 'Camila L.',
    authorization: {
      version: 'inscricao-2026-12-v1',
      text: 'Autorizo Camila L., da Clínica Girassol, a ver o posto de Theo Lima.',
      at: '2026-11-29T12:00:00.000Z',
    },
    confirmedAt: null,
    endedAt: null,
    createdAt: '2026-11-29T12:00:00.000Z',
    ...over,
  }
}

type Call = { path: string; method: string; body: unknown }
const calls: Call[] = []
let answer: (call: Call) => { status: number; body: unknown } = () => ({ status: 503, body: {} })
const originalFetch = globalThis.fetch

beforeEach(() => {
  calls.length = 0
  pushes.length = 0
  refreshes = 0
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

function purchase(enrollmentId: string) {
  return {
    mode: 'purchase',
    checkoutId: '60000000-0000-4000-8000-000000000014',
    origin: { kind: 'institution-enrollment', enrollmentId },
    offer: monthly,
    contact: { nome: 'Marina Lima', email: 'marina@example.test', cpf: '', telefone: '' },
    birth: '',
    address: null,
    status: 'PAID',
    accessGranted: true,
    payment: { status: 'PAID' },
    termsUrl: '/termos',
    privacyUrl: '/privacidade',
    termsVersion: 'plano-codigo-2026-12-15',
    config: { kind: 'purchase', offerRef: monthly.slug },
  }
}

function renderClient(over: Partial<Parameters<typeof InscricaoClient>[0]> = {}) {
  return render(
    <InscricaoClient
      code={clinic}
      professionals={[{ ref: 'convite-camila', shortName: 'Camila L.' }]}
      asksGrade={false}
      authorizationVersion="inscricao-2026-12-v1"
      enrollments={[]}
      profiles={[]}
      canAddChild
      limitMessage={null}
      familyPlanSku={null}
      prices={prices}
      alreadyHasPlan={lib.alreadyHasPlan('clinica', community)}
      parent={{ firstName: 'Marina', email: 'marina@example.test' }}
      today="2026-11-29"
      {...over}
    />,
  )
}

describe('lote 14: os textos da inscrição pelo código', () => {
  test('títulos, preços e letra miúda saem das ofertas e do tipo da instituição', () => {
    expect(lib.codeHeadline('clinica', 'Clínica Girassol')).toBe(
      'A Clínica Girassol convidou a sua família para o Sistema Zero',
    )
    expect(lib.codeHeadline('escola', 'Escola Sol')).toBe(
      'Criação de Jogos no contraturno da Escola Sol',
    )
    expect(lib.planPriceLines(prices).map(text)).toEqual([
      'R$ 69,90 por mês',
      'ou 6 meses por R$ 399 no Pix',
    ])
    expect(lib.paymentLines(prices).map(text)).toEqual([
      'No cartão, R$ 69,90 por mês, sem fidelidade',
      'No Pix, 6 meses por R$ 399',
      'O CPF, para a nota fiscal, você informa ao pagar.',
    ])
    expect(lib.finePrint(prices)).toBe(
      'Você pode cancelar quando quiser, na área dos pais, e a criança usa até o fim do mês pago. Nos primeiros 7 dias, devolvemos o valor inteiro. No Pix, o acesso vale pelos 6 meses pagos.',
    )
    expect(lib.finePrint(prices, 'Theo')).toContain('e Theo usa até o fim do mês pago')
    expect(
      lib.planCardItems({
        kind: 'clinica',
        institutionName: 'Clínica Girassol',
        professionalName: 'Camila L.',
        maxProfiles: 2,
      }),
    ).toContain('O acompanhamento de Camila L., com o que vocês combinarem')
  })
  test('o "R$ 97" vem da oferta da Comunidade; sem ela, "o plano completo"', () => {
    expect(text(lib.alreadyHasPlan('clinica', community).text)).toContain(
      'Quem paga R$ 97 continua nos R$ 97 e não paga nada a mais.',
    )
    expect(text(lib.alreadyHasPlan('escola', community).title)).toBe('Já paga os R$ 97?')
    expect(lib.alreadyHasPlan('clinica', null).text).toContain(
      'Quem paga o plano completo continua nele',
    )
    expect(lib.alreadyHasPlan('escola', null).title).toBe('Já paga o plano completo?')
  })
  test('o teto, a idade e o aviso da área dos pais', () => {
    // Com o perfil extra à venda agora (plan-options com canBuy e a oferta), o recado aponta Planos.
    expect(lib.profileLimitMessage(2, 2, true)).toBe(
      'O plano cobre até 2 crianças, e a sua família já tem 2 perfis. Escolha uma delas. Para uma terceira criança, inclua um perfil extra em Conta, na tela Planos.',
    )
    // Sem como comprar (limite de 3, sem plano ativo, sem a oferta, sem o módulo): o Atendimento.
    expect(lib.profileLimitMessage(2, 2, false)).toBe(
      'O plano cobre até 2 crianças, e a sua família já tem 2 perfis. Escolha uma delas. Para uma terceira criança, fale com o Atendimento.',
    )
    expect(
      lib
        .profileLimitMessage(5, 5, false)
        .endsWith('Para mais uma criança, fale com o Atendimento.'),
    ).toBe(true)
    expect(lib.predictedProfileLimit({ kind: 'none' }, 2)).toBe(2)
    expect(lib.predictedProfileLimit({ kind: 'limited', maxProfiles: 3 }, 2)).toBe(3)
    expect(lib.childAgeLabel('Bia', '2025-11-29', '2026-11-29')).toBe('Bia, 1 ano')
    expect(lib.childAgeLabel('Theo', '2017-03-04', '2026-11-29')).toBe('Theo, 9 anos')
    expect(lib.childAgeLabel('Lia', null, '2026-11-29')).toBe('Lia')
    expect(
      lib.enrollmentAlerts([
        enrollment({ status: 'aguardando_crianca' }),
        enrollment({ id: 'outra', status: 'confirmada' }),
      ]),
    ).toEqual([
      {
        id: ENROLLMENT_ID,
        title: 'A inscrição de Theo Lima na Clínica Girassol espera você.',
        href: `/pais/inscricao/${ENROLLMENT_ID}`,
      },
    ])
  })
  test('nenhuma frase usa pronome para a criança ou o profissional', () => {
    const sees = lib.whatInstitutionSees(enrollment({ status: 'confirmada' }))
    const end = lib.endFollowUpTexts(enrollment({ status: 'confirmada' }))
    for (const phrase of [
      sees,
      end.text,
      lib.codeIntro('clinica', 'Clínica Girassol'),
      lib.existingPlanText('comunidade-dos-criadores', 'Theo'),
    ])
      expect(/\s(ele|ela|dele|dela)\s/i.test(` ${phrase} `)).toBe(false)
    expect(sees).toContain('Camila L. da Clínica Girassol vê o posto de Theo Lima')
  })
})

describe('lote 14: a página pública do código no Kids', () => {
  test('sessão de criança: só o recado para chamar um adulto, sem preço nem instituição', () => {
    render(<CodigoPublico view={{ kind: 'student', code: 'GIRASSOL-CRIAR' }} />)
    expect(
      screen.queryByText(
        'Esta página é para os responsáveis. Peça a um adulto da sua família para abrir este link.',
      ) !== null,
    ).toBe(true)
    const link = screen.getByRole('link', { name: 'Sou o responsável' })
    expect(link.getAttribute('href')).toBe(
      '/login/responsavel?next=%2Fpais%2Fcodigo%2FGIRASSOL-CRIAR',
    )
    const page = document.body.textContent ?? ''
    expect(page.includes('R$')).toBe(false)
    expect(page.includes('Girassol')).toBe(false)
  })
  test('código disponível: o convite, "Já tenho conta" e o cadastro', async () => {
    render(<CodigoPublico view={{ kind: 'code', code: clinic }} />)
    expect(
      screen.getByRole('heading', {
        name: 'A Clínica Girassol convidou a sua família para o Sistema Zero',
      }) !== null,
    ).toBe(true)
    expect(
      screen.getByRole('link', { name: 'Já tenho conta no Sistema Zero' }).getAttribute('href'),
    ).toBe('/login/responsavel?next=%2Fpais%2Fcodigo%2FGIRASSOL-CRIAR')
    // Nada de pessoas na página pública: só o nome e o tipo da instituição.
    expect((document.body.textContent ?? '').includes('Camila')).toBe(false)
    answer = () => ({ status: 409, body: { error: { code: 'EMAIL_ALREADY_IN_USE' } } })
    fireEvent.change(screen.getByLabelText('Seu nome completo'), {
      target: { value: 'Marina Lima' },
    })
    fireEvent.change(screen.getByLabelText('Seu e-mail'), {
      target: { value: 'marina@example.test' },
    })
    fireEvent.change(screen.getByLabelText('Seu celular'), { target: { value: '(11) 98888-7777' } })
    fireEvent.change(screen.getByLabelText('Crie uma senha'), {
      target: { value: 'senha-forte-123' },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Criar minha conta e continuar' }))
    })
    await waitFor(() => expect(calls.length).toBe(1))
    expect(calls[0]).toEqual({
      path: '/api/codigo/conta',
      method: 'POST',
      body: {
        code: 'GIRASSOL-CRIAR',
        firstName: 'Marina',
        lastName: 'Lima',
        email: 'marina@example.test',
        phone: '11988887777',
        password: 'senha-forte-123',
      },
    })
    await waitFor(() =>
      expect(
        screen.queryByText('Já existe uma conta com este e-mail. Entre com ela para continuar.') !==
          null,
      ).toBe(true),
    )
  })
  test('pausada e não encontrado', () => {
    render(<CodigoPublico view={{ kind: 'code', code: { ...clinic, state: 'pausada' } }} />)
    expect(
      screen.queryByText(
        'As inscrições pelo código da Clínica Girassol estão pausadas. Fale com Clínica Girassol para saber quando voltam.',
      ) !== null,
    ).toBe(true)
    cleanup()
    render(<CodigoPublico view={{ kind: 'not-found' }} />)
    expect(screen.queryByText('Não encontramos este código') !== null).toBe(true)
    expect(screen.queryByLabelText('Código que você recebeu') !== null).toBe(true)
  })
})

describe('lote 14: a inscrição na área dos pais', () => {
  test('família nova: só "Cadastrar outra criança"; gravar abre o mini checkout da inscrição, e o Pronto leva aos próximos passos', async () => {
    renderClient()
    expect(screen.getAllByRole('radio').length).toBe(1)
    fireEvent.click(screen.getByRole('radio', { name: /Cadastrar outra criança/ }))
    fireEvent.change(screen.getByLabelText('Como a criança é chamada'), {
      target: { value: 'Theo Lima' },
    })
    fireEvent.change(screen.getByLabelText('Data de nascimento'), {
      target: { value: '2017-03-04' },
    })
    fireEvent.change(screen.getByLabelText('Quem atende a criança na clínica'), {
      target: { value: 'convite-camila' },
    })
    // A autorização fala do profissional escolhido, sem pronome para a criança.
    expect(
      screen.queryByText(
        /^Autorizo Camila L\., da Clínica Girassol, a ver o posto de Theo Lima/,
      ) !== null,
    ).toBe(true)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Sou responsável por Theo Lima.' }))
    answer = (call) =>
      call.path === '/api/codigo/inscricoes'
        ? { status: 201, body: { enrollment: enrollment() } }
        : { status: 200, body: purchase(ENROLLMENT_ID) }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Theo Lima e pagar' }))
    })
    await waitFor(() => expect(calls.some((c) => c.path === '/api/commerce')).toBe(true))
    expect(calls[0]).toEqual({
      path: '/api/codigo/inscricoes',
      method: 'POST',
      body: {
        code: 'GIRASSOL-CRIAR',
        child: { name: 'Theo Lima', birthDate: '2017-03-04' },
        professionalRef: 'convite-camila',
        authorizationVersion: 'inscricao-2026-12-v1',
        responsible: true,
      },
    })
    expect(calls.find((c) => c.path === '/api/commerce')?.body).toMatchObject({
      action: 'inspect',
      origin: { kind: 'institution-enrollment', enrollmentId: ENROLLMENT_ID },
      place: 'pais-codigo',
    })
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: 'Ver os próximos passos' }) !== null).toBe(true),
    )
    // Lote 19: depois do pagamento, a página da inscrição abre com os três passos.
    expect(screen.getByRole('link', { name: 'Ver os próximos passos' }).getAttribute('href')).toBe(
      `/pais/inscricao/${ENROLLMENT_ID}?pronto=1`,
    )
  })
  test('sem escolher quem atende, a frase do serviço e nada é gravado', async () => {
    renderClient()
    fireEvent.click(screen.getByRole('radio', { name: /Cadastrar outra criança/ }))
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /e pagar$/ }))
    })
    expect(screen.queryByText('Escolha quem atende a criança na lista.') !== null).toBe(true)
    expect(calls).toEqual([])
  })
  test('família com perfis: a criança já inscrita fica desligada, com o link da inscrição', () => {
    renderClient({
      profiles: [
        { id: '80000000-0000-4000-8000-000000000001', name: 'Bia', label: 'Bia, 7 anos' },
        { id: '80000000-0000-4000-8000-000000000002', name: 'Caio', label: 'Caio, 10 anos' },
      ],
      enrollments: [
        enrollment({
          status: 'confirmada',
          child: { profileId: '80000000-0000-4000-8000-000000000002', name: 'Caio' },
        }),
      ],
    })
    expect(screen.queryByRole('radio', { name: /Bia, 7 anos/ }) !== null).toBe(true)
    expect(screen.queryByRole('radio', { name: /Caio/ }) === null).toBe(true)
    expect(screen.queryByText(/Inscrição feita/) !== null).toBe(true)
    expect(screen.getByRole('link', { name: 'Ver a inscrição' }).getAttribute('href')).toBe(
      `/pais/inscricao/${ENROLLMENT_ID}`,
    )
  })
  test('teto atingido: "Cadastrar outra criança" desligado com o recado', () => {
    const message = lib.profileLimitMessage(2, 2, false)
    renderClient({
      profiles: [
        { id: '80000000-0000-4000-8000-000000000001', name: 'Bia', label: 'Bia, 7 anos' },
        { id: '80000000-0000-4000-8000-000000000002', name: 'Caio', label: 'Caio, 10 anos' },
      ],
      canAddChild: false,
      limitMessage: message,
    })
    const radio = screen.getByRole('radio', { name: /Cadastrar outra criança/ })
    expect(radio.hasAttribute('disabled')).toBe(true)
    expect(screen.queryByText(message) !== null).toBe(true)
  })
  test('plano da família ativo: o passo do pagamento vira "Inscrever <nome>", sem cobrar', async () => {
    renderClient({
      familyPlanSku: 'comunidade-dos-criadores',
      profiles: [{ id: '80000000-0000-4000-8000-000000000001', name: 'Bia', label: 'Bia, 7 anos' }],
    })
    fireEvent.change(screen.getByLabelText('Quem atende a criança na clínica'), {
      target: { value: 'nao-sei' },
    })
    fireEvent.click(screen.getByRole('radio', { name: /Bia, 7 anos/ }))
    expect(
      screen.queryByText(
        'Sua família já tem o plano da família. Você continua nele, com o Mural e o Clube dos Criadores, e inscreve Bia sem pagar nada a mais.',
      ) !== null,
    ).toBe(true)
    // "Ainda não sei": a autorização fala da equipe.
    expect(screen.queryByText(/^Autorizo a equipe da Clínica Girassol/) !== null).toBe(true)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Sou responsável por Bia.' }))
    answer = (call) =>
      call.path === '/api/codigo/inscricoes'
        ? {
            status: 201,
            body: {
              enrollment: enrollment({
                child: { profileId: '80000000-0000-4000-8000-000000000001', name: 'Bia' },
              }),
            },
          }
        : { status: 200, body: { outcome: 'confirmada', enrollment: null } }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Bia' }))
    })
    await waitFor(() => expect(pushes).toEqual([`/pais/inscricao/${ENROLLMENT_ID}?pronto=1`]))
    expect(calls.map((c) => c.path)).toEqual([
      '/api/codigo/inscricoes',
      `/api/codigo/inscricoes/${ENROLLMENT_ID}/plano-existente`,
    ])
    expect(calls[0]?.body).toMatchObject({
      child: { profileId: '80000000-0000-4000-8000-000000000001' },
      professionalRef: null,
    })
    expect(calls.some((c) => c.path === '/api/commerce')).toBe(false)
  })
  test('retomada: a inscrição esperando o pagamento reabre o mini checkout, sem gravar de novo', async () => {
    renderClient({
      profiles: [{ id: '80000000-0000-4000-8000-000000000001', name: 'Bia', label: 'Bia, 7 anos' }],
      enrollments: [
        enrollment({ child: { profileId: '80000000-0000-4000-8000-000000000001', name: 'Bia' } }),
      ],
    })
    fireEvent.click(screen.getByRole('radio', { name: /Bia, 7 anos/ }))
    expect(screen.queryByText('A inscrição de Bia espera o pagamento.') !== null).toBe(true)
    answer = () => ({ status: 200, body: purchase(ENROLLMENT_ID) })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Ver o pagamento' }))
    })
    await waitFor(() => expect(calls.length).toBe(1))
    expect(calls[0]?.path).toBe('/api/commerce')
    expect(calls[0]?.body).toMatchObject({
      origin: { kind: 'institution-enrollment', enrollmentId: ENROLLMENT_ID },
    })
  })
  test('o erro do serviço aparece com a frase da tela', async () => {
    renderClient({
      profiles: [{ id: '80000000-0000-4000-8000-000000000001', name: 'Bia', label: 'Bia, 7 anos' }],
    })
    fireEvent.change(screen.getByLabelText('Quem atende a criança na clínica'), {
      target: { value: 'nao-sei' },
    })
    fireEvent.click(screen.getByRole('radio', { name: /Bia, 7 anos/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Sou responsável por Bia.' }))
    answer = () => ({ status: 409, body: { error: { code: 'AUTHORIZATION_CHANGED' } } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Bia e pagar' }))
    })
    await waitFor(() =>
      expect(
        screen.queryByText('O texto da autorização mudou. Leia de novo e confirme.') !== null,
      ).toBe(true),
    )
    expect(refreshes).toBe(1)
  })
})

describe('lote 15: as frases de troca que voltam (9.4) e a última inscrição', () => {
  test('"Já tem o plano da família?" e "Já paga os R$ 97?" ganham a frase da troca', () => {
    for (const kind of ['clinica', 'escola'] as const)
      expect(
        lib.alreadyHasPlan(kind, community, true).text.endsWith(lib.CODE_PLAN_SWITCH_TEXT),
      ).toBe(true)
    expect(lib.CODE_PLAN_SWITCH_TEXT).toBe(
      'Se preferir, pode trocar para o plano pelo código, em Conta, na tela Planos. A troca acontece no fim do período pago.',
    )
  })
  test('com a Comunidade ativa, o passo do pagamento aponta a troca na tela Planos', () => {
    renderClient({
      familyPlanSku: 'comunidade-dos-criadores',
      profiles: [{ id: '80000000-0000-4000-8000-000000000001', name: 'Bia', label: 'Bia, 7 anos' }],
    })
    expect(screen.queryByText(new RegExp(`^${lib.CODE_PLAN_SWITCH_HINT}`)) !== null).toBe(true)
    expect(screen.getByRole('link', { name: 'Ver os planos' }).getAttribute('href')).toBe(
      '/pais/conta/planos',
    )
    cleanup()
    renderClient({
      familyPlanSku: 'plano-familia-codigo',
      profiles: [{ id: '80000000-0000-4000-8000-000000000001', name: 'Bia', label: 'Bia, 7 anos' }],
    })
    expect(screen.queryByRole('link', { name: 'Ver os planos' }) === null).toBe(true)
  })
  test('a última inscrição que dá o preço do código e a frase da regra adotada 31', () => {
    const confirmed = enrollment({ status: 'confirmada' })
    const other = enrollment({ id: 'outra-inscricao', status: 'confirmada' })
    expect(lib.isLastCodePriceEnrollment(confirmed, [confirmed])).toBe(true)
    expect(lib.isLastCodePriceEnrollment(confirmed, [confirmed, other])).toBe(false)
    // A outra não dá o preço (a instituição não vende pelo código, ou foi encerrada).
    expect(
      lib.isLastCodePriceEnrollment(confirmed, [
        confirmed,
        { ...other, institutionSellsCodePlan: false },
        enrollment({ id: 'encerrada', status: 'encerrada' }),
      ]),
    ).toBe(true)
    expect(lib.isLastCodePriceEnrollment(enrollment(), [enrollment()])).toBe(false)
    expect(lib.lastCodePlanEnrollmentText({ kind: 'subscription' })).toBe(
      'Sem outra inscrição, você não consegue assinar de novo nem renovar pelo preço do código. A mensal continua até você cancelar, em Conta.',
    )
    expect(
      lib.lastCodePlanEnrollmentText({ kind: 'until', paidUntil: '2027-03-03T15:00:00.000Z' }),
    ).toBe(
      'Sem outra inscrição, você não consegue assinar de novo nem renovar pelo preço do código. O plano pago vale até 3 de março de 2027.',
    )
    expect(lib.endFollowUpTexts(confirmed).text.includes('Sem outra inscrição')).toBe(false)
  })
  test('o teto aponta o perfil extra só quando o plan-options deixa comprar', () => {
    const extras = options().extraProfiles
    expect(canBuyExtraProfileNow(options())).toBe(true)
    // No limite de 3, sem plano ativo, sem a oferta no catálogo ou sem a leitura (módulo fora).
    const blocked = [
      options({
        extraProfiles: { ...extras, active: 3, nextSlot: null, canBuy: false, reason: 'limit' },
      }),
      options({
        current: { state: 'none' },
        extraProfiles: { ...extras, canBuy: false, reason: 'no-plan' },
      }),
      options({ offers: { ...OFFERS, extraProfile: null } }),
      options({ extraProfiles: { ...extras, canBuy: false, reason: 'no-offer' } }),
      null,
    ]
    for (const view of blocked) {
      expect(canBuyExtraProfileNow(view)).toBe(false)
      expect(
        lib
          .profileLimitMessage(2, 2, canBuyExtraProfileNow(view))
          .endsWith('fale com o Atendimento.'),
      ).toBe(true)
    }
  })
  test('o plano lido nos planos: só a mensal que renova continua "até você cancelar"', () => {
    expect(lib.lastCodePlanFrom(subscriptionPlan('code'))).toEqual({ kind: 'subscription' })
    // A mensal do código já cancelada vale até o fim do período pago, como o plano de 6 meses.
    const canceled = lib.lastCodePlanFrom(subscriptionPlan('code', { renewing: false }))
    expect(canceled).toEqual({ kind: 'until', paidUntil: '2026-10-03T15:00:00.000Z' })
    const canceledText = lib.lastCodePlanEnrollmentText(canceled ?? { kind: 'unknown' })
    expect(canceledText).toBe(
      'Sem outra inscrição, você não consegue assinar de novo nem renovar pelo preço do código. O plano pago vale até 3 de outubro de 2026.',
    )
    expect(canceledText.includes('A mensal continua')).toBe(false)
    expect(lib.lastCodePlanFrom(CODE_SIX_MONTHS)).toEqual({
      kind: 'until',
      paidUntil: CODE_SIX_MONTHS.paidUntil,
    })
    // Sem o plano pelo código ativo, a frase não entra.
    expect(lib.lastCodePlanFrom(subscriptionPlan('community'))).toBe(null)
    expect(lib.lastCodePlanFrom({ state: 'none' })).toBe(null)
    expect(lib.lastCodePlanFrom({ state: 'manual', sku: 'plano-familia-codigo' })).toBe(null)
  })
})
