import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { resolve } from 'node:path'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import {
  CODE_SIX_MONTHS,
  COMMUNITY_MONTHLY_RENEWING,
  enrollment,
  OFFERS,
  options,
  quote,
  SCHEDULED_CHANGE,
  SUB_EXTRA_1,
  SUB_EXTRA_2,
  subscriptionPlan,
} from './fixtures/family-plan-options'

/**
 * A Conta (B8) do lote 15 (contrato `docs/familias-e-escolas/contratos/lote-15-planos.md`, seção
 * 9.1): "Você paga hoje" nos estados do plano, "De onde vem o acesso de cada filho" (com o recado
 * de cobertura e o do perfil extra sem plano), "Se algo mudar", "Tenho um código" e "Seus dados".
 * Os preços saem das ofertas da leitura, nunca escritos à mão.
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

const lib = await import('../src/lib/planos')
const { PayingToday } = await import('../src/app/pais/conta/_components/paying-today')
const { ChildrenAccess } = await import('../src/app/pais/conta/_components/children-access')
const { IfSomethingChanges } = await import(
  '../src/app/pais/conta/_components/if-something-changes'
)
const { CodeButton } = await import('../src/app/pais/conta/_components/code-dialog')
const { AccountData } = await import('../src/app/pais/conta/_components/account-data')
const { ProfileAllowanceNote } = await import('../src/app/pais/profile-allowance-note')
const { PlanosClient } = await import('../src/app/pais/conta/planos/planos-client')

const text = (value: string) => value.replace(/ /g, ' ')
const page = () => text(document.body.textContent ?? '')
// O dia da B9: 3 de setembro de 2026, no meio da tarde em São Paulo.
const NOW = new Date('2026-09-03T18:00:00.000Z')
const MAX = { code: 2, community: 2 }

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

describe('lote 15: "Você paga hoje" nos estados do plano', () => {
  const pay = (view: ReturnType<typeof options>) =>
    lib.payingToday(view, { maxProfiles: MAX, now: NOW })
  test('a mensal pelo código renovando: preço, plano, instituição, cartão e próxima cobrança', () => {
    const view = pay(options())
    expect(text(view.title)).toBe('R$ 69,90 por mês')
    expect(view.lines.map(text)).toEqual([
      'É o plano pelo código da Clínica Girassol, para até 2 filhos. O plano de R$ 97 acrescenta o Arquipélago, o ranking geral e o Mural e o Clube dos Criadores.',
      'No cartão final 4321. Próxima cobrança em 3 de outubro.',
    ])
  })
  test('a assinatura cancelada e ainda valendo: até quando vale, sem próxima cobrança', () => {
    const current = subscriptionPlan('code', { renewing: false })
    expect(pay(options({ current })).lines.map(text)).toContain(
      'Seu plano vale até 3 de outubro. Não há próxima cobrança.',
    )
  })
  test('os 6 meses no Pix: o preço do catálogo e que não renova sozinho', () => {
    const view = pay(options({ current: CODE_SIX_MONTHS }))
    expect(text(view.title)).toBe('R$ 399 por 6 meses, pago no Pix')
    expect(view.lines).toEqual(['Vale até 3 de março de 2027. Não renova sozinho.'])
  })
  test('o plano de R$ 97: com a inscrição elegível, o preço do código como dica', () => {
    const view = pay(options({ current: COMMUNITY_MONTHLY_RENEWING }))
    expect(text(view.title)).toBe('R$ 97 por mês')
    expect(view.lines.map(text)).toEqual([
      'É o plano de R$ 97, para até 2 filhos.',
      'Com o código da Clínica Girassol, o plano pelo código custa R$ 69,90 por mês.',
      'No cartão final 4321. Próxima cobrança em 3 de outubro.',
    ])
    const notEligible = pay(
      options({
        current: COMMUNITY_MONTHLY_RENEWING,
        eligibility: { codePlan: 'no', institutions: [] },
      }),
    )
    expect(notEligible.lines.some((line) => line.includes('Com o código'))).toBe(false)
  })
  test('a anual da Comunidade no Pix: vale até e o lembrete de sempre', () => {
    const view = pay(
      options({
        current: {
          state: 'active',
          sku: 'comunidade-dos-criadores',
          offerId: OFFERS.communityAnnual.id,
          offerSlug: OFFERS.communityAnnual.slug,
          paidUntil: '2027-09-03T15:00:00.000Z',
          billing: { kind: 'one-time', purchasedAt: '2026-09-03T15:00:00.000Z' },
        },
      }),
    )
    expect(text(view.title)).toBe('R$ 970 por ano, pago no Pix')
    expect(view.lines).toEqual([
      'Vale até 3 de setembro de 2027. Perto do fim, mandamos o lembrete para renovar.',
    ])
  })
  test('liberado pela equipe, sem plano (com e sem a dica do código) e leitura incompleta', () => {
    expect(
      pay(options({ current: { state: 'manual', sku: 'comunidade-dos-criadores' } })).title,
    ).toBe('O plano da família foi liberado pela nossa equipe.')
    const none = pay(options({ current: { state: 'none' } }))
    expect(none.title).toBe('Você não paga nenhum plano agora.')
    expect(none.lines.map(text)).toEqual([
      'Com o código da Clínica Girassol, o plano da família custa R$ 69,90 por mês.',
    ])
    expect(pay(options({ current: { state: 'unknown' } })).title).toBe(lib.FAMILY_PLAN_READ_FAILED)
  })
  test('perfis extras (uma linha cada) e a troca guardada', () => {
    const view = pay(
      options({
        current: COMMUNITY_MONTHLY_RENEWING,
        openChange: { ...SCHEDULED_CHANGE, availableOn: '2026-10-03' },
        extraProfiles: {
          active: 2,
          max: 3,
          nextSlot: 3,
          canBuy: true,
          reason: null,
          subscriptions: [
            { subscriptionId: SUB_EXTRA_1, renewing: true, paidUntil: '2026-10-01T15:00:00.000Z' },
            { subscriptionId: SUB_EXTRA_2, renewing: false, paidUntil: '2026-09-20T15:00:00.000Z' },
          ],
        },
      }),
    )
    expect(view.extras.map((line) => text(line.text))).toEqual([
      'Mais 1 perfil extra, R$ 39,90 por mês.',
      'Mais 1 perfil extra, que termina em 20 de setembro.',
    ])
    expect(view.change).toEqual({
      lead: 'Troca guardada.',
      text: 'Em 3 de outubro, mandamos o link para assinar o plano pelo código.',
    })
    const ready = pay(options({ openChange: { ...SCHEDULED_CHANGE, availableOn: '2026-09-03' } }))
    expect(ready.change).toEqual({
      lead: 'Sua troca está pronta.',
      text: 'Assine o plano pelo código para continuar.',
    })
  })
})

describe('lote 15: o bloco "Você paga hoje" na tela', () => {
  test('com a assinatura renovando: "Ver os planos", "Trocar o cartão" e "Cancelar o plano"', () => {
    render(<PayingToday view={options()} maxProfiles={MAX} childNames={['Theo']} />)
    expect(screen.getByRole('link', { name: 'Ver os planos' }).getAttribute('href')).toBe(
      '/pais/conta/planos',
    )
    expect(screen.queryByRole('button', { name: 'Trocar o cartão' }) !== null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Cancelar o plano' }) !== null).toBe(true)
  })
  test('pago adiantado ou sem plano: nada de trocar cartão nem cancelar', () => {
    render(
      <PayingToday
        view={options({ current: CODE_SIX_MONTHS })}
        maxProfiles={MAX}
        childNames={[]}
      />,
    )
    expect(screen.queryByRole('button', { name: 'Trocar o cartão' }) === null).toBe(true)
    expect(screen.queryByRole('button', { name: 'Cancelar o plano' }) === null).toBe(true)
  })
  test('a leitura falhou: a frase e o caminho para os planos', () => {
    render(<PayingToday view={null} maxProfiles={MAX} childNames={[]} />)
    expect(screen.queryByText(lib.FAMILY_PLAN_READ_FAILED) !== null).toBe(true)
    expect(screen.queryByRole('link', { name: 'Ver os planos' }) !== null).toBe(true)
  })
  test('cancelar com perfis extras marcados: o BFF recebe só a escolha e a tela diz o resultado', async () => {
    const view = options({
      openChange: SCHEDULED_CHANGE,
      extraProfiles: {
        active: 2,
        max: 3,
        nextSlot: 3,
        canBuy: true,
        reason: null,
        subscriptions: [
          { subscriptionId: SUB_EXTRA_1, renewing: true, paidUntil: '2026-10-01T15:00:00.000Z' },
          { subscriptionId: SUB_EXTRA_2, renewing: true, paidUntil: '2026-10-02T15:00:00.000Z' },
        ],
      },
    })
    render(<PayingToday view={view} maxProfiles={MAX} childNames={['Theo', 'Lia']} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar o plano' }))
    const dialog = screen.getByRole('dialog', { name: 'Cancelar o plano?' })
    const inside = text(dialog.textContent ?? '')
    expect(inside).toContain('Tudo o que Theo e Lia criaram continua guardado.')
    expect(inside).toContain('Cancelar também os 2 perfis extras (R$ 39,90 por mês cada).')
    expect(inside).toContain('Os perfis extras continuam sendo cobrados até você cancelar cada um.')
    expect(inside).toContain('A troca guardada também é desfeita.')
    fireEvent.click(within(dialog).getByRole('checkbox'))
    expect(text(dialog.textContent ?? '').includes('continuam sendo cobrados')).toBe(false)
    answer = () => ({
      status: 200,
      body: {
        plan: 'canceled',
        extras: [
          { subscriptionId: SUB_EXTRA_1, result: 'canceled' },
          { subscriptionId: SUB_EXTRA_2, result: 'canceled' },
        ],
        change: 'canceled',
      },
    })
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar o plano' }))
    })
    await waitFor(() => expect(refreshes).toBe(1))
    expect(calls).toEqual([
      { path: '/api/parents/planos/cancelar', method: 'POST', body: { extraProfiles: true } },
    ])
    expect(
      screen.queryByText(
        'Plano cancelado. Ele continua até o fim do período pago, sem cobrança nova.',
      ) !== null,
    ).toBe(true)
  })
  test('cancelar com uma troca em andamento: a frase do servidor fica na janela e a tela relê', async () => {
    const busy = 'Há uma troca de plano em andamento. Espere ela terminar para cancelar.'
    render(<PayingToday view={options()} maxProfiles={MAX} childNames={['Theo']} />)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar o plano' }))
    const dialog = screen.getByRole('dialog', { name: 'Cancelar o plano?' })
    answer = () => ({ status: 409, body: { error: { code: 'PLAN_CHANGE_BUSY', message: busy } } })
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Cancelar o plano' }))
    })
    await waitFor(() => expect(refreshes).toBe(1))
    expect(within(dialog).queryByRole('alert')?.textContent).toBe(busy)
    expect(calls).toEqual([
      { path: '/api/parents/planos/cancelar', method: 'POST', body: { extraProfiles: false } },
    ])
    // Nada foi cancelado: a janela continua aberta, sem a frase de plano cancelado.
    expect(page().includes('Plano cancelado')).toBe(false)
  })
})

describe('lote 15: de onde vem o acesso de cada filho', () => {
  test('a inscrição confirmada, por onde entra e o link da inscrição', () => {
    render(
      <ChildrenAccess
        view={options()}
        items={[
          { id: 'p1', name: 'Theo', enrollments: [enrollment()] },
          {
            id: 'p2',
            name: 'Lia',
            enrollments: [
              enrollment({
                id: '70000000-0000-4000-8000-000000000016',
                institutionName: 'Colégio Araucária',
                institutionKind: 'escola',
                grade: 'ef6',
                child: { profileId: 'p2', name: 'Lia' },
              }),
            ],
          },
        ]}
        maxProfiles={2}
      />,
    )
    expect(page()).toContain('Clínica Girassol, atendimento')
    expect(page()).toContain('Entra pelo seu plano, com o código da Clínica Girassol.')
    expect(page()).toContain('Colégio Araucária, contraturno, 6º ano')
    expect(page()).toContain('Entra pelo seu plano, com o código do Colégio Araucária.')
    expect(
      screen
        .getByRole('link', { name: 'Ver a inscrição na Clínica Girassol' })
        .getAttribute('href'),
    ).toBe('/pais/inscricao/70000000-0000-4000-8000-000000000015')
    expect(page().includes('Nada foi apagado')).toBe(false)
  })
  test('o plano de R$ 97, sem plano, e o recado de cobertura acima do teto', () => {
    expect(
      lib.childAccessLine(options({ current: COMMUNITY_MONTHLY_RENEWING }), [])?.replace(/ /g, ' '),
    ).toBe('Entra pelo seu plano de R$ 97.')
    expect(lib.childAccessLine(options({ current: { state: 'none' } }), [])).toBe(
      'Sem o plano da família agora.',
    )
    expect(
      lib.childAccessLine(
        options({ current: { state: 'manual', sku: 'comunidade-dos-criadores' } }),
        [],
      ),
    ).toBe('Entra pelo plano da família.')
    render(
      <ChildrenAccess
        view={options()}
        items={['Theo', 'Lia', 'Bia', 'Davi'].map((name, index) => ({
          id: `p${index}`,
          name,
          enrollments: [],
        }))}
        maxProfiles={3}
      />,
    )
    expect(page()).toContain(
      'O plano cobre 3 crianças, e a sua família tem 4 perfis. Nada foi apagado. Para criar outro perfil, inclua um perfil extra.',
    )
  })
  test('o perfil extra pago sem o plano da família', () => {
    expect(
      lib.extraWithoutPlanNote(
        options({
          current: { state: 'none' },
          extraProfiles: {
            active: 1,
            max: 3,
            nextSlot: null,
            canBuy: false,
            reason: 'no-plan',
            subscriptions: [{ subscriptionId: SUB_EXTRA_1, renewing: true, paidUntil: null }],
          },
        }),
      ),
    ).toBe(
      'Você tem 1 perfil extra sem o plano da família. Cada perfil extra só soma uma criança com um plano ativo. Para não pagar mais, cancele em Minhas compras.',
    )
  })
})

describe('lote 15: "Se algo mudar"', () => {
  test('o cancelar, o vínculo do código e o perfil extra', () => {
    render(
      <IfSomethingChanges
        view={options({
          extraProfiles: { ...options().extraProfiles, active: 1 },
        })}
        childNames={['Theo', 'Lia']}
      />,
    )
    expect(page()).toContain('Tudo o que Theo e Lia criaram continua guardado.')
    expect(page()).toContain(
      'Se a família deixar de ter vínculo com uma escola ou instituição, você não consegue assinar de novo nem renovar pelo preço do código. Nada é cancelado sem você pedir.',
    )
    expect(page()).toContain('Se um perfil extra terminar, nenhum perfil é apagado.')
    expect(page()).toContain('Em qualquer mudança, o que eles criaram continua com eles.')
  })
})

describe('lote 15: "Tenho um código" e "Seus dados"', () => {
  test('o código vai ao BFF e a tela segue para a inscrição', async () => {
    render(<CodeButton />)
    fireEvent.click(screen.getByRole('button', { name: 'Tenho um código' }))
    expect(
      screen.queryByRole('dialog', { name: 'Digite o código que você recebeu' }) !== null,
    ).toBe(true)
    fireEvent.change(screen.getByLabelText('Código que você recebeu'), {
      target: { value: 'girassol criar' },
    })
    answer = () => ({ status: 200, body: { next: '/pais/codigo/GIRASSOL-CRIAR' } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    })
    await waitFor(() => expect(pushes).toEqual(['/pais/codigo/GIRASSOL-CRIAR']))
    expect(calls[0]).toEqual({
      path: '/api/parents/codigo',
      method: 'POST',
      body: { code: 'girassol criar' },
    })
  })
  test('código fora da forma: a frase da tela', async () => {
    render(<CodeButton />)
    fireEvent.click(screen.getByRole('button', { name: 'Tenho um código' }))
    fireEvent.change(screen.getByLabelText('Código que você recebeu'), { target: { value: 'x' } })
    answer = () => ({ status: 400, body: { error: { code: 'INVALID_CODE' } } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    })
    await waitFor(() =>
      expect(
        screen.queryByText(
          'Confira o código: ele tem letras, números e hífen, como GIRASSOL-CRIAR.',
        ) !== null,
      ).toBe(true),
    )
    expect(pushes).toEqual([])
  })
  test('"Alterar" grava nome, sobrenome e celular pelo PATCH de sempre', async () => {
    render(
      <AccountData
        me={{
          firstName: 'Marina',
          lastName: 'Lima',
          email: 'marina@example.test',
          phone: '11988887777',
        }}
      />,
    )
    expect(page()).toContain('Marina Lima')
    expect(page()).toContain('(11) 98888-7777')
    fireEvent.click(screen.getByRole('button', { name: 'Alterar' }))
    expect(page()).toContain('Para trocar o e-mail, fale com o Atendimento.')
    fireEvent.change(screen.getByLabelText('Sobrenome'), { target: { value: 'Souza' } })
    answer = () => ({ status: 200, body: { user: {} } })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    })
    await waitFor(() => expect(calls.length).toBe(1))
    expect(calls[0]).toEqual({
      path: '/api/auth/me',
      method: 'PATCH',
      body: { firstName: 'Marina', lastName: 'Souza', phone: '11988887777' },
    })
    await waitFor(() => expect(page().includes('Marina Souza')).toBe(true))
  })
})

describe('lote 15: o perfil extra no teto (Família)', () => {
  test('com o plano ativo e abaixo do limite: "Incluir um perfil extra", com o preço da oferta', () => {
    const extra = lib.extraProfileOffer(options())
    expect(extra === null ? null : text(extra.priceText)).toBe('R$ 39,90 por mês')
    render(
      <ProfileAllowanceNote
        allowance={{ kind: 'limited', maxProfiles: 2 }}
        profilesCount={2}
        extraProfile={extra}
      />,
    )
    expect(page()).toContain(
      'Você usou todos os 2 perfis do seu plano. Cada criança a mais entra com um perfil extra, por R$ 39,90 por mês.',
    )
    expect(screen.getByRole('link', { name: 'Incluir um perfil extra' }).getAttribute('href')).toBe(
      '/pais/conta/planos',
    )
  })
  test('sem plano ou no limite de perfis extras: o recado de antes', () => {
    expect(
      lib.extraProfileOffer(
        options({ extraProfiles: { ...options().extraProfiles, canBuy: false, reason: 'limit' } }),
      ),
    ).toBe(null)
    expect(lib.extraProfileOffer(null)).toBe(null)
    render(
      <ProfileAllowanceNote allowance={{ kind: 'limited', maxProfiles: 2 }} profilesCount={2} />,
    )
    expect(screen.queryByRole('link', { name: 'Incluir um perfil extra' }) === null).toBe(true)
    expect(page()).toContain('fale com a gente no Atendimento')
  })
})

describe('lote 16: a Conta e a tela Planos com o plano de cortesia da instituição', () => {
  // A cortesia de dezembro: o acesso vai até 00:00 de São Paulo de 3 de janeiro (a folga).
  const COURTESY_CURRENT = {
    state: 'manual' as const,
    sku: 'plano-familia-codigo' as const,
    courtesy: { accessUntil: '2027-01-03T03:00:00.000Z' },
  }
  const DECEMBER = new Date('2026-12-10T15:00:00.000Z')
  const manualTargets = [
    OFFERS.codeMonthly.slug,
    OFFERS.codeSixMonths.slug,
    OFFERS.communityMonthly.slug,
    OFFERS.communityAnnual.slug,
  ].map((offerSlug) => quote({ offerSlug, mode: 'not-allowed', reason: 'manual-plan' }))
  const courtesyView = () => options({ current: COURTESY_CURRENT, targets: manualTargets })

  test('"Você paga hoje": plano de cortesia, sem cobrança, até o último dia do mês (não o da folga)', () => {
    const view = lib.payingToday(courtesyView(), { maxProfiles: MAX, now: DECEMBER })
    expect(view.title).toBe('Plano de cortesia da instituição.')
    expect(view.lines).toEqual([
      'Sem cobrança. O acesso vale até 31 de dezembro e é renovado todo mês enquanto a instituição tiver 20 famílias pagantes pelo código.',
    ])
    expect(lib.courtesyLastDayFrom('2027-01-03T03:00:00.000Z')).toBe('2026-12-31')
    expect(lib.courtesyLastDayFrom('2026-03-03T03:00:00.000Z')).toBe('2026-02-28')
    expect(lib.courtesyLastDayFrom('ontem')).toBeNull()
    // Na tela: nada de trocar cartão nem cancelar (ninguém paga).
    render(<PayingToday view={courtesyView()} maxProfiles={MAX} childNames={['Theo']} />)
    expect(page()).toContain('Plano de cortesia da instituição.')
    expect(screen.queryByRole('button', { name: 'Cancelar o plano' }) === null).toBe(true)
    expect(page().includes('Trocar o cartão')).toBe(false)
  })

  test('a linha de cada filho e o recado dos alvos', () => {
    expect(lib.childAccessLine(courtesyView(), [enrollment()])).toBe(
      'Entra pelo plano de cortesia.',
    )
    const manualQuote = manualTargets[0] ?? quote({ offerSlug: 'x', reason: 'manual-plan' })
    expect(lib.notAllowedMessage(manualQuote, DECEMBER, COURTESY_CURRENT)).toBe(
      'O seu plano é uma cortesia da instituição. Para trocar de plano, fale com o Atendimento.',
    )
    expect(lib.COURTESY_PLAN_MESSAGE).toBe(
      'O seu plano é uma cortesia da instituição. Para trocar de plano, fale com o Atendimento.',
    )
    // O liberado pela equipe continua com o recado de antes.
    expect(
      lib.notAllowedMessage(manualQuote, DECEMBER, {
        state: 'manual',
        sku: 'comunidade-dos-criadores',
      }),
    ).toBe(lib.MANUAL_PLAN_MESSAGE)
  })

  test('Planos: o cartão do código marcado, o recado do Atendimento e nenhuma troca', () => {
    render(
      <PlanosClient
        view={courtesyView()}
        maxProfiles={MAX}
        enrollments={[enrollment()]}
        childNames={['Theo']}
        profileLimit={2}
      />,
    )
    const code = within(screen.getByRole('region', { name: 'Plano pelo código' }))
    expect(code.queryByText('O seu plano') !== null).toBe(true)
    expect(code.queryByText(lib.COURTESY_PLAN_MESSAGE) !== null).toBe(true)
    const community = within(screen.getByRole('region', { name: /^Plano de R\$\s97$/ }))
    expect(community.queryByText('O seu plano') === null).toBe(true)
    expect(page().includes(lib.MANUAL_PLAN_MESSAGE)).toBe(false)
    for (const name of [
      'Assinar este plano',
      'Passar para este plano',
      'Mudar a periodicidade',
      'Cancelar o plano',
    ])
      expect(screen.queryByRole('button', { name }) === null).toBe(true)
  })

  // Revisão do lote 16: do último dia do mês liberado até vencer (00:00 do dia 3), a cortesia que
  // não renovou cota como sem plano (`courtesyPlanEnding` do core), no relógio do `checkedAt`.
  const purchaseTargets = [
    OFFERS.codeMonthly.slug,
    OFFERS.codeSixMonths.slug,
    OFFERS.communityMonthly.slug,
    OFFERS.communityAnnual.slug,
  ].map((offerSlug) => quote({ offerSlug, mode: 'purchase', reason: null }))
  const showPlanos = (view: ReturnType<typeof options>) =>
    render(
      <PlanosClient
        view={view}
        maxProfiles={MAX}
        enrollments={[enrollment()]}
        childNames={['Theo']}
        profileLimit={2}
      />,
    )
  const ENDING_TEXT =
    'A cortesia da instituição termina em 31 de dezembro. Para continuar, assine um plano.'

  test('meio do mês: o recado de hoje (Atendimento), sem compra', () => {
    const mid = options({
      current: COURTESY_CURRENT,
      targets: manualTargets,
      checkedAt: '2026-12-15T15:00:00.000Z',
    })
    expect(lib.courtesyEnding(mid)).toBe(false)
    showPlanos(mid)
    expect(page()).toContain(lib.COURTESY_PLAN_MESSAGE)
    expect(page().includes(ENDING_TEXT)).toBe(false)
    expect(screen.queryByRole('button', { name: 'Assinar este plano' }) === null).toBe(true)
    // A Conta, no mesmo relógio, ainda fala da renovação.
    expect(lib.payingToday(mid, { maxProfiles: MAX }).lines[0]).toContain('é renovado todo mês')
  })

  test('último dia do mês liberado: o recado de fim e a compra que a cotação libera', async () => {
    const last = options({
      current: COURTESY_CURRENT,
      targets: purchaseTargets,
      // 12h de São Paulo de 31 de dezembro.
      checkedAt: '2026-12-31T15:00:00.000Z',
    })
    expect(lib.courtesyEnding(last)).toBe(true)
    // Na folga (antes de 00:00 do dia 3) continua no fim; o dia 30 ainda não.
    expect(lib.courtesyEnding({ ...last, checkedAt: '2027-01-02T20:00:00.000Z' })).toBe(true)
    expect(lib.courtesyEnding({ ...last, checkedAt: '2026-12-30T20:00:00.000Z' })).toBe(false)
    showPlanos(last)
    const code = within(screen.getByRole('region', { name: 'Plano pelo código' }))
    expect(code.queryByText(ENDING_TEXT) !== null).toBe(true)
    expect(page().includes(lib.COURTESY_PLAN_MESSAGE)).toBe(false)
    expect(code.queryByRole('button', { name: 'Assinar este plano' }) !== null).toBe(true)
    const community = within(screen.getByRole('region', { name: /^Plano de R\$\s97$/ }))
    // O cartão do código é o da cortesia; o recado de fim só aparece nele.
    expect(community.queryByText(ENDING_TEXT) === null).toBe(true)
    fireEvent.click(community.getByRole('button', { name: 'Assinar este plano' }))
    const dialog = screen.getByRole('dialog', { name: 'Como você quer pagar?' })
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: /Mensal no cartão/ }))
    })
    await waitFor(() => expect(calls.some((c) => c.path === '/api/commerce')).toBe(true))
    expect(calls.find((c) => c.path === '/api/commerce')?.body).toMatchObject({
      action: 'inspect',
      origin: { kind: 'family-plan', offerRef: OFFERS.communityMonthly.slug },
      place: 'pais-planos',
    })
    // A Conta diz o mesmo, sem prometer a renovação.
    expect(lib.payingToday(last, { maxProfiles: MAX }).lines).toEqual([ENDING_TEXT])
  })
})

describe('lote 15: a criança nunca vê preço nem oferta', () => {
  test('as páginas Conta e Planos mandam a sessão da criança ao login do responsável', async () => {
    // Num processo próprio: os doubles dos módulos do servidor não vazam para os outros arquivos.
    const child = Bun.spawn(
      [
        process.execPath,
        'test',
        resolve(import.meta.dir, 'fixtures/conta-planos-guard.fixture.tsx'),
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
      expect(out + err).toContain('2 pass')
    } finally {
      clearTimeout(timer)
      if (child.exitCode === null) child.kill()
    }
  }, 35_000)
})
