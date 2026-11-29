import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { resolve } from 'node:path'
import type { CommerceCatalogOffer } from '@sistemazero/core/commerce'
import type {
  InstitutionCodePublicView,
  InstitutionEnrollmentView,
} from '@sistemazero/core/institutions'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

/**
 * O plano de cortesia na inscrição pelo código (Famílias e Escolas, lote 16; contrato
 * `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seções 3.4, 10.3 e 13.9): com a
 * indicação da instituição, o passo do pagamento vira "Plano de cortesia" (sem preço), o botão grava
 * a inscrição e chama a cortesia, a criança já inscrita usa a cortesia, a família que já paga vê o
 * aviso, os erros têm as frases do contrato e a sessão de aluno não vê nada. O BFF é falso (o `fetch`).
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
const { InscricaoClient } = await import('../src/app/pais/codigo/[codigo]/inscricao-client')

const text = (value: string) => value.replace(/ /g, ' ')
const page = () => text(document.body.textContent ?? '')
const ENROLLMENT_ID = '70000000-0000-4000-8000-000000000016'
const ENROLLED_ID = '70000000-0000-4000-8000-000000000017'
const COURTESY = { id: '90000000-0000-4000-8000-000000000016', childName: 'Theo' }
const BIA = '80000000-0000-4000-8000-000000000001'
const CAIO = '80000000-0000-4000-8000-000000000002'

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
  content: { maxProfiles: 2, paymentMethods: ['card'] },
  includes: [],
}
const prices = lib.codePlanPrices({ monthly, sixMonths: null })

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
    professionalName: null,
    authorization: {
      version: 'inscricao-2026-12-v1',
      text: 'Autorizo a equipe da Clínica Girassol a ver o posto de Theo Lima.',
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

function renderClient(over: Partial<Parameters<typeof InscricaoClient>[0]> = {}) {
  return render(
    <InscricaoClient
      code={clinic}
      professionals={[]}
      asksGrade={false}
      authorizationVersion="inscricao-2026-12-v1"
      enrollments={[]}
      profiles={[]}
      canAddChild
      limitMessage={null}
      familyPlanSku={null}
      prices={prices}
      alreadyHasPlan={lib.alreadyHasPlan('clinica', null, true)}
      parent={{ firstName: 'Marina', email: 'marina@example.test' }}
      today="2026-11-29"
      courtesy={COURTESY}
      {...over}
    />,
  )
}

/** Cadastrar Theo Lima e marcar a autorização (o caminho da criança nova). */
function fillNewChild() {
  fireEvent.click(screen.getByRole('radio', { name: /Cadastrar outra criança/ }))
  fireEvent.change(screen.getByLabelText('Como a criança é chamada'), {
    target: { value: 'Theo Lima' },
  })
  fireEvent.change(screen.getByLabelText('Data de nascimento'), {
    target: { value: '2017-03-04' },
  })
  fireEvent.click(screen.getByRole('checkbox', { name: 'Sou responsável por Theo Lima.' }))
}

const courtesyPath = (id: string) => `/api/codigo/inscricoes/${id}/cortesia`

describe('lote 16: as frases do plano de cortesia', () => {
  test('o passo, o botão, o bloco das crianças já inscritas e o cartão da direita', () => {
    expect(lib.courtesyStepTitle('clinica')).toBe('5. Plano de cortesia')
    expect(lib.courtesyStepTitle('parceira')).toBe('5. Plano de cortesia')
    expect(lib.courtesyStepTitle('escola')).toBe('2. Plano de cortesia')
    expect(
      lib.courtesyLines({
        institutionName: 'Clínica Girassol',
        childName: 'Theo',
        paidPlan: false,
      }),
    ).toEqual([
      'A Clínica Girassol indicou a sua família para um plano de cortesia. Com ele, Theo entra no plano da família pelo código, sem pagar.',
      'O plano de cortesia vale por mês e é renovado enquanto a Clínica Girassol tiver 20 famílias pagantes pelo código. Se não for renovado, avisamos por e-mail antes de terminar. Nada é cobrado.',
    ])
    expect(
      lib.courtesyLines({ institutionName: 'Colégio Araucária', childName: null, paidPlan: true }),
    ).toEqual([
      'O Colégio Araucária indicou a sua família para um plano de cortesia. Com ele, a criança entra no plano da família pelo código, sem pagar.',
      'O plano de cortesia vale por mês e é renovado enquanto o Colégio Araucária tiver 20 famílias pagantes pelo código. Se não for renovado, avisamos por e-mail antes de terminar. Nada é cobrado.',
      'Sua família já paga o plano da família. A cortesia vale junto. Se quiser parar de pagar, cancele em Conta, na tela Planos. Nada é cancelado sem você pedir.',
    ])
    // Fora da tabela de artigos, o nome sozinho.
    expect(
      lib.courtesyLines({ institutionName: 'Girassol', childName: 'Bia', paidPlan: false })[1],
    ).toContain('enquanto Girassol tiver 20 famílias')
    expect(lib.courtesyButtonText('Theo')).toBe('Inscrever Theo com a cortesia')
    expect(lib.courtesyButtonText(null)).toBe('Inscrever a criança com a cortesia')
    expect(lib.courtesyEnrolledTexts('Clínica Girassol')).toEqual({
      title: 'Plano de cortesia da Clínica Girassol',
      text: 'A Clínica Girassol indicou a sua família para um plano de cortesia.',
    })
    expect(lib.courtesyUseButtonText('Caio')).toBe('Usar a cortesia na inscrição de Caio')
    expect(lib.courtesyPlanCardTitle('Clínica Girassol')).toBe(
      'O plano da família, com a cortesia da Clínica Girassol',
    )
    expect(lib.COURTESY_NO_COST_LINE).toBe('Sem custo para a família enquanto a cortesia valer')
    expect(
      lib
        .courtesyEnrolledFor([
          enrollment(),
          enrollment({ id: 'a', status: 'confirmada' }),
          enrollment({ id: 'b', status: 'aguardando_crianca' }),
          enrollment({ id: 'c', status: 'encerrada' }),
        ])
        .map((item) => item.id),
    ).toEqual(['a', 'b'])
  })
  test('as frases dos erros do aceite: a do serviço vence; sem ela, a do contrato', () => {
    const ctx = { childName: 'Theo', institutionName: 'Clínica Girassol' }
    expect(lib.courtesyErrorMessage({ code: 'COURTESY_NOT_FOUND', status: 404 }, ctx)).toBe(
      'Não encontramos um plano de cortesia para o seu e-mail na Clínica Girassol. Confira se você entrou com o e-mail que a Clínica Girassol usou na indicação.',
    )
    // O envelope sem frase chega com a frase genérica do cliente: vale a da tela.
    expect(
      lib.courtesyErrorMessage(
        { code: 'COURTESY_TAKEN', status: 409, message: 'Algo deu errado.' },
        ctx,
      ),
    ).toBe('Esta cortesia já está na inscrição de outra criança da sua família.')
    expect(lib.courtesyErrorMessage({ code: 'COURTESY_UNAVAILABLE', status: 409 }, ctx)).toBe(
      'A Clínica Girassol não está oferecendo o plano pelo código agora.',
    )
    expect(
      lib.courtesyErrorMessage(
        { code: 'COURTESY_UNAVAILABLE', status: 409, message: 'Frase do serviço.' },
        ctx,
      ),
    ).toBe('Frase do serviço.')
    for (const error of [
      { code: 'SERVICE_UNAVAILABLE', status: 502 },
      { code: 'ERROR', status: 504 },
      {},
    ])
      expect(lib.courtesyErrorMessage(error, ctx)).toBe(
        'Não foi possível liberar a cortesia agora. Tente de novo em instantes.',
      )
    expect(lib.courtesyErrorMessage({ code: 'TOO_MANY_ATTEMPTS', status: 429 }, ctx)).toBe(
      'Muitas tentativas. Aguarde um minuto e tente de novo.',
    )
    expect(
      lib.courtesyErrorMessage(
        { code: 'ENROLLMENT_UNAVAILABLE', status: 409, message: 'Esta inscrição foi cancelada.' },
        ctx,
      ),
    ).toBe('Esta inscrição foi cancelada.')
    // Revisão: a indicação que mudou no meio do aceite tem frase própria, e a do serviço vence.
    expect(lib.courtesyErrorMessage({ code: 'COURTESY_STATE', status: 409 }, ctx)).toBe(
      'Esta cortesia não está mais disponível. Fale com a instituição.',
    )
    expect(
      lib.courtesyErrorMessage(
        { code: 'COURTESY_STATE', status: 409, message: 'Esta indicação já foi encerrada.' },
        ctx,
      ),
    ).toBe('Esta indicação já foi encerrada.')
    expect(
      lib.courtesyErrorMessage(
        { code: 'COURTESY_INVALID', status: 400, message: 'Algo deu errado.' },
        ctx,
      ),
    ).toBe('Esta cortesia não está mais disponível. Fale com a instituição.')
    for (const code of [
      'COURTESY_STATE',
      'COURTESY_INVALID',
      'COURTESY_UNAVAILABLE',
      'COURTESY_NOT_FOUND',
      'COURTESY_TAKEN',
    ])
      expect(lib.courtesyErrorIsStale({ code })).toBe(true)
    for (const code of ['SERVICE_UNAVAILABLE', 'TOO_MANY_ATTEMPTS', undefined])
      expect(lib.courtesyErrorIsStale({ code })).toBe(false)
  })
  test('sem artigo nem pronome para a criança, e sem travessão', () => {
    const phrases = [
      ...lib.courtesyLines({
        institutionName: 'Clínica Girassol',
        childName: 'Theo',
        paidPlan: true,
      }),
      lib.courtesyButtonText('Theo'),
      lib.courtesyEnrolledTexts('Clínica Girassol').text,
      lib.courtesyUseButtonText('Theo'),
      lib.courtesyErrorMessage(
        { code: 'COURTESY_NOT_FOUND' },
        {
          childName: 'Theo',
          institutionName: 'Clínica Girassol',
        },
      ),
    ]
    for (const phrase of phrases) {
      expect(/\s(ele|ela|dele|dela|o Theo|a Theo)\s/i.test(` ${phrase} `)).toBe(false)
      expect(/[—–]/.test(phrase)).toBe(false)
    }
  })
})

describe('lote 16: o passo "Plano de cortesia" na inscrição', () => {
  test('criança nova: o passo sem preço, o cartão da cortesia; o botão grava, chama a cortesia e vai aos próximos passos', async () => {
    renderClient()
    expect(screen.queryByRole('heading', { name: '5. Plano de cortesia' }) !== null).toBe(true)
    expect(screen.queryByRole('heading', { name: '5. Pagamento' }) === null).toBe(true)
    // Nenhum preço, nenhum "Já tem o plano", nenhum destino do pagamento, nenhuma letra miúda.
    expect(page().includes('R$')).toBe(false)
    expect(page().includes('Já tem o plano da família?')).toBe(false)
    expect(page().includes('Para onde vai o pagamento')).toBe(false)
    expect(page().includes('Você pode cancelar quando quiser')).toBe(false)
    expect(
      screen.queryByRole('heading', {
        name: 'O plano da família, com a cortesia da Clínica Girassol',
      }) !== null,
    ).toBe(true)
    expect(screen.queryByText('Sem custo para a família enquanto a cortesia valer') !== null).toBe(
      true,
    )
    expect(screen.queryByText('Todos os cursos da Jornada do Criador') !== null).toBe(true)
    // A família que não paga não vê o aviso de cancelar.
    expect(page().includes('Sua família já paga o plano da família.')).toBe(false)

    fillNewChild()
    expect(
      screen.queryByText(
        'A Clínica Girassol indicou a sua família para um plano de cortesia. Com ele, Theo Lima entra no plano da família pelo código, sem pagar.',
      ) !== null,
    ).toBe(true)
    answer = (call) =>
      call.path === '/api/codigo/inscricoes'
        ? { status: 201, body: { enrollment: enrollment() } }
        : { status: 200, body: { enrollment: enrollment({ status: 'confirmada' }) } }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Theo Lima com a cortesia' }))
    })
    await waitFor(() => expect(pushes).toEqual([`/pais/inscricao/${ENROLLMENT_ID}?pronto=1`]))
    expect(calls.map((c) => [c.path, c.method, c.body])).toEqual([
      [
        '/api/codigo/inscricoes',
        'POST',
        {
          code: 'GIRASSOL-CRIAR',
          child: { name: 'Theo Lima', birthDate: '2017-03-04' },
          authorizationVersion: 'inscricao-2026-12-v1',
          responsible: true,
        },
      ],
      [courtesyPath(ENROLLMENT_ID), 'POST', {}],
    ])
    expect(
      calls.some((c) => c.path === '/api/commerce' || c.path.endsWith('/plano-existente')),
    ).toBe(false)
  })

  test('a criança nova começa com o nome que a instituição escreveu na indicação', () => {
    renderClient()
    fireEvent.click(screen.getByRole('radio', { name: /Cadastrar outra criança/ }))
    const field = screen.getByLabelText('Como a criança é chamada') as HTMLInputElement
    expect(field.value).toBe('Theo')
    expect(screen.getByRole('button', { name: 'Inscrever Theo com a cortesia' }) !== null).toBe(
      true,
    )
  })

  test('escola: o passo é "2. Plano de cortesia"', () => {
    renderClient({
      code: { ...clinic, institutionName: 'Escola Sol', institutionKind: 'escola' },
      asksGrade: true,
    })
    expect(screen.queryByRole('heading', { name: '2. Plano de cortesia' }) !== null).toBe(true)
    expect(screen.queryByRole('heading', { name: '2. Pagamento' }) === null).toBe(true)
  })

  test('inscrição esperando o pagamento: usa a cortesia sem gravar de novo', async () => {
    renderClient({
      profiles: [{ id: BIA, name: 'Bia', label: 'Bia, 7 anos' }],
      enrollments: [enrollment({ child: { profileId: BIA, name: 'Bia' } })],
    })
    fireEvent.click(screen.getByRole('radio', { name: /Bia, 7 anos/ }))
    answer = () => ({ status: 200, body: { enrollment: enrollment({ status: 'confirmada' }) } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Bia com a cortesia' }))
    })
    await waitFor(() => expect(pushes).toEqual([`/pais/inscricao/${ENROLLMENT_ID}?pronto=1`]))
    expect(calls.map((c) => c.path)).toEqual([courtesyPath(ENROLLMENT_ID)])
  })

  test('criança já inscrita aqui: "Usar a cortesia na inscrição de <nome>"', async () => {
    renderClient({
      profiles: [
        { id: BIA, name: 'Bia', label: 'Bia, 7 anos' },
        { id: CAIO, name: 'Caio', label: 'Caio, 10 anos' },
      ],
      enrollments: [
        enrollment({
          id: ENROLLED_ID,
          status: 'confirmada',
          child: { profileId: CAIO, name: 'Caio' },
        }),
      ],
    })
    expect(
      screen.queryByRole('heading', { name: 'Plano de cortesia da Clínica Girassol' }) !== null,
    ).toBe(true)
    expect(
      screen.queryByText('A Clínica Girassol indicou a sua família para um plano de cortesia.') !==
        null,
    ).toBe(true)
    answer = () => ({ status: 200, body: { enrollment: enrollment({ id: ENROLLED_ID }) } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Usar a cortesia na inscrição de Caio' }))
    })
    await waitFor(() => expect(pushes).toEqual([`/pais/inscricao/${ENROLLED_ID}?pronto=1`]))
    expect(calls).toEqual([{ path: courtesyPath(ENROLLED_ID), method: 'POST', body: {} }])
  })

  test('sem indicação, nada de cortesia (a inscrição de sempre)', () => {
    renderClient({
      courtesy: null,
      enrollments: [
        enrollment({
          id: ENROLLED_ID,
          status: 'confirmada',
          child: { profileId: CAIO, name: 'Caio' },
        }),
      ],
    })
    expect(page().includes('cortesia')).toBe(false)
    expect(screen.queryByRole('heading', { name: '5. Pagamento' }) !== null).toBe(true)
  })

  test('a família que já paga também aceita: o aviso de cancelar em Planos, e nada de "plano existente"', async () => {
    renderClient({ familyPlanSku: 'plano-familia-codigo', paidPlan: true })
    expect(
      screen.queryByText(
        'Sua família já paga o plano da família. A cortesia vale junto. Se quiser parar de pagar, cancele em Conta, na tela Planos. Nada é cancelado sem você pedir.',
      ) !== null,
    ).toBe(true)
    fillNewChild()
    answer = (call) =>
      call.path === '/api/codigo/inscricoes'
        ? { status: 201, body: { enrollment: enrollment() } }
        : { status: 200, body: { enrollment: enrollment({ status: 'confirmada' }) } }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Theo Lima com a cortesia' }))
    })
    await waitFor(() => expect(pushes.length).toBe(1))
    expect(calls.map((c) => c.path)).toEqual([
      '/api/codigo/inscricoes',
      courtesyPath(ENROLLMENT_ID),
    ])
  })

  test('a cortesia recusada: a frase do serviço, a página relê, e tentar de novo não grava outra inscrição', async () => {
    renderClient()
    fillNewChild()
    // Tipo largo: a mesma variável responde o erro e, depois, a inscrição confirmada.
    let courtesyAnswer: { status: number; body: unknown } = {
      status: 404,
      body: {
        error: {
          code: 'COURTESY_NOT_FOUND',
          message:
            'Não encontramos um plano de cortesia para o seu e-mail na Clínica Girassol. Confira se você entrou com o e-mail que a Clínica Girassol usou na indicação.',
        },
      },
    }
    answer = (call) =>
      call.path === '/api/codigo/inscricoes'
        ? { status: 201, body: { enrollment: enrollment() } }
        : courtesyAnswer
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Theo Lima com a cortesia' }))
    })
    await waitFor(() =>
      expect(
        screen.queryByText(
          'Não encontramos um plano de cortesia para o seu e-mail na Clínica Girassol. Confira se você entrou com o e-mail que a Clínica Girassol usou na indicação.',
        ) !== null,
      ).toBe(true),
    )
    expect(refreshes).toBe(1)
    expect(pushes).toEqual([])

    // A liberação que não deu certo agora (502): a frase do contrato.
    courtesyAnswer = {
      status: 502,
      body: {
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Não foi possível liberar a cortesia agora. Tente de novo em instantes.',
        },
      },
    }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Theo Lima com a cortesia' }))
    })
    await waitFor(() =>
      expect(
        screen.queryByText(
          'Não foi possível liberar a cortesia agora. Tente de novo em instantes.',
        ) !== null,
      ).toBe(true),
    )
    // A inscrição foi gravada uma vez só, e o 502 (tentar de novo) não relê a página.
    expect(calls.filter((c) => c.path === '/api/codigo/inscricoes')).toHaveLength(1)
    expect(calls.filter((c) => c.path === courtesyPath(ENROLLMENT_ID))).toHaveLength(2)
    expect(refreshes).toBe(1)

    // Revisão do lote 16: corrigir o nome da criança nova grava de novo (o serviço atualiza a
    // inscrição pendente), e a cortesia vai com os dados novos.
    fireEvent.change(screen.getByLabelText('Como a criança é chamada'), {
      target: { value: 'Theo Souza' },
    })
    courtesyAnswer = { status: 200, body: { enrollment: enrollment({ status: 'confirmada' }) } }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Theo Souza com a cortesia' }))
    })
    await waitFor(() => expect(pushes).toEqual([`/pais/inscricao/${ENROLLMENT_ID}?pronto=1`]))
    const creates = calls.filter((c) => c.path === '/api/codigo/inscricoes')
    expect(creates).toHaveLength(2)
    expect(creates[1]?.body).toMatchObject({
      child: { name: 'Theo Souza', birthDate: '2017-03-04' },
    })
    expect(calls.at(-1)?.path).toBe(courtesyPath(ENROLLMENT_ID))
  })

  test('mudar a data de nascimento depois da falha também grava de novo', async () => {
    renderClient()
    fillNewChild()
    let courtesyStatus = 502
    answer = (call) =>
      call.path === '/api/codigo/inscricoes'
        ? { status: 201, body: { enrollment: enrollment() } }
        : courtesyStatus === 200
          ? { status: 200, body: { enrollment: enrollment({ status: 'confirmada' }) } }
          : {
              status: courtesyStatus,
              body: { error: { code: 'SERVICE_UNAVAILABLE', message: 'Tente de novo.' } },
            }
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Theo Lima com a cortesia' }))
    })
    await waitFor(() => expect(calls.length).toBe(2))
    fireEvent.change(screen.getByLabelText('Data de nascimento'), {
      target: { value: '2016-05-06' },
    })
    courtesyStatus = 200
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Theo Lima com a cortesia' }))
    })
    await waitFor(() => expect(pushes.length).toBe(1))
    const creates = calls.filter((c) => c.path === '/api/codigo/inscricoes')
    expect(creates.map((c) => c.body)).toMatchObject([
      { child: { birthDate: '2017-03-04' } },
      { child: { birthDate: '2016-05-06' } },
    ])
  })

  test('a indicação cancelada no meio do aceite: a frase de que a cortesia saiu, e a página relê', async () => {
    renderClient({
      profiles: [{ id: BIA, name: 'Bia', label: 'Bia, 7 anos' }],
      enrollments: [enrollment({ child: { profileId: BIA, name: 'Bia' } })],
    })
    fireEvent.click(screen.getByRole('radio', { name: /Bia, 7 anos/ }))
    // Envelope sem frase (o cliente põe "Algo deu errado."): vale a frase da tela.
    answer = () => ({ status: 409, body: { error: { code: 'COURTESY_STATE' } } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Inscrever Bia com a cortesia' }))
    })
    await waitFor(() =>
      expect(
        screen.queryByText('Esta cortesia não está mais disponível. Fale com a instituição.') !==
          null,
      ).toBe(true),
    )
    expect(refreshes).toBe(1)
    expect(pushes).toEqual([])
    expect(calls.map((c) => c.path)).toEqual([courtesyPath(ENROLLMENT_ID)])
  })

  test('a liberação recusada de vez (COURTESY_UNAVAILABLE com frase própria) no bloco: a frase e a página relê', async () => {
    renderClient({
      enrollments: [
        enrollment({
          id: ENROLLED_ID,
          status: 'confirmada',
          child: { profileId: CAIO, name: 'Caio' },
        }),
      ],
    })
    answer = () => ({
      status: 409,
      body: {
        error: {
          code: 'COURTESY_UNAVAILABLE',
          message: 'Não foi possível liberar a cortesia. Fale com a Clínica Girassol.',
        },
      },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Usar a cortesia na inscrição de Caio' }))
    })
    await waitFor(() =>
      expect(
        screen.queryByText('Não foi possível liberar a cortesia. Fale com a Clínica Girassol.') !==
          null,
      ).toBe(true),
    )
    expect(refreshes).toBe(1)
    expect(pushes).toEqual([])
  })

  test('a criança já inscrita com a cortesia de outra criança: a frase no bloco', async () => {
    renderClient({
      enrollments: [
        enrollment({
          id: ENROLLED_ID,
          status: 'confirmada',
          child: { profileId: CAIO, name: 'Caio' },
        }),
      ],
    })
    answer = () => ({
      status: 409,
      body: {
        error: {
          code: 'COURTESY_TAKEN',
          message: 'Esta cortesia já está na inscrição de outra criança da sua família.',
        },
      },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Usar a cortesia na inscrição de Caio' }))
    })
    await waitFor(() =>
      expect(
        screen.queryByText(
          'Esta cortesia já está na inscrição de outra criança da sua família.',
        ) !== null,
      ).toBe(true),
    )
    expect(pushes).toEqual([])
    expect(refreshes).toBe(1)
  })
})

describe('lote 16: a criança nunca vê a cortesia', () => {
  test('a página da inscrição manda a sessão da criança ao login do responsável, sem ler nada', async () => {
    // Num processo próprio: os doubles dos módulos do servidor não vazam para os outros arquivos.
    const child = Bun.spawn(
      [
        process.execPath,
        'test',
        resolve(import.meta.dir, 'fixtures/codigo-cortesia-guard.fixture.tsx'),
      ],
      { cwd: resolve(import.meta.dir, '..'), stdout: 'pipe', stderr: 'pipe', windowsHide: true },
    )
    const timer = setTimeout(() => child.kill(), 30_000)
    try {
      const [code, out, err] = await Promise.all([
        child.exited,
        new Response(child.stdout).text(),
        new Response(child.stderr).text(),
      ])
      expect(code, out + err).toBe(0)
      expect(out + err).toContain('1 pass')
    } finally {
      clearTimeout(timer)
      if (child.exitCode === null) child.kill()
    }
  }, 35_000)
})
