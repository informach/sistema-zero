import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type {
  InstitutionPersonView,
  SchoolAdminView,
  SchoolChargeView,
  SchoolContractView,
} from '@sistemazero/core/institutions'
import { SCHOOL_PRICE_BANDS, schoolMonthlyPrice } from '@sistemazero/core/school-pricing'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

const pushed: string[] = []
const nextNavigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nextNavigation,
  useRouter: () => ({
    back: () => {},
    forward: () => {},
    prefetch: () => {},
    push: (href: string) => pushed.push(href),
    refresh: () => {},
    replace: () => {},
  }),
}))

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { SchoolsClient } = await import('../src/app/admin/escolas/schools-client')
const { SchoolDetailClient } = await import('../src/app/admin/escolas/[id]/school-detail-client')

/**
 * As telas de Escolas do Admin (Sistema Zero Escola, lote G): a lista com o resumo de cada escola,
 * a "Nova escola", o contrato com o preço do mês calculado pelo core, a cobrança do mês e o
 * convite da gestão. ⚠️ Nenhum `expect` recebe elemento do DOM (o Bun formataria o documento
 * inteiro na falha): compara-se texto, contagem e booleano.
 */

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const CONTRACT = '7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'
const INV = '11111111-1111-4111-8111-111111111111'
const MES_88 = 20 * 14_900 + 30 * 12_900 + 38 * 10_900

const institution = (over: Record<string, unknown> = {}) => ({
  id: ID,
  kind: 'escola',
  name: 'Escola Ipê Amarelo',
  slug: 'escola-ipe-amarelo',
  contractModes: ['grade'],
  status: 'em_uso',
  document: '12345678000190',
  unitName: 'Unidade Centro',
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  pendingInvitations: 0,
  staffEntries: [],
  ...over,
})

function contractView(over: Partial<SchoolContractView> = {}): SchoolContractView {
  const seats = over.seats ?? 88
  return {
    id: CONTRACT,
    status: 'ativo',
    seats,
    maxTeachers: 4,
    priceBands: [...SCHOOL_PRICE_BANDS],
    monthly: schoolMonthlyPrice(seats),
    implantationCents: 149_000,
    startsOn: '2030-02-01',
    endsOn: '2030-12-31',
    noticeOn: null,
    modules: [],
    createdBy: 'u1',
    createdAt: '2026-12-01T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
    ...over,
  }
}

function school(over: Partial<SchoolAdminView> = {}): SchoolAdminView {
  return {
    unitName: 'Unidade Centro',
    contracts: [],
    charges: [],
    steps: [],
    seatsUsed: 0,
    teachers: { active: 0, invited: 0 },
    classes: [],
    ...over,
  }
}

type Call = { url: string; method: string; body: unknown }
const originalFetch = globalThis.fetch
let calls: Call[] = []

function mockFetch(handle: (call: Call) => Response | undefined) {
  calls = []
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const call = {
      url: String(url),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    calls.push(call)
    return (
      handle(call) ??
      Response.json({ error: { code: 'X', message: 'sem fixture' } }, { status: 500 })
    )
  }) as typeof fetch
}

const flush = () => act(async () => new Promise((r) => setTimeout(r, 0)))

async function mount(node: React.ReactNode) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(node))
  await flush()
  await flush()
  return { container, root }
}

const text = () => document.body.textContent ?? ''
const byText = (selector: string, label: string) =>
  [...document.querySelectorAll(selector)].filter((el) => el.textContent?.trim() === label)
const click = async (el: Element | undefined) => {
  if (!el) throw new Error('elemento não encontrado')
  await act(async () => (el as HTMLElement).click())
  await flush()
  await flush()
}
const setValue = async (el: Element | null, value: string) =>
  act(async () => {
    if (!el) throw new Error('campo não encontrado')
    const proto =
      el instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : el instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
    el.dispatchEvent(
      new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }),
    )
  })
const submit = async (form: Element | null) => {
  if (!form) throw new Error('formulário não encontrado')
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })
  await flush()
  await flush()
}
const posts = (suffix: string) =>
  calls.filter((c) => c.method !== 'GET' && c.url.endsWith(suffix)).map((c) => c.body)

beforeEach(() => {
  pushed.length = 0
})
afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Escolas: a lista', () => {
  test('colunas, unidade, situação em texto, vagas em uso, cobranças e o bloco que não carregou', async () => {
    mockFetch((call) =>
      call.url.startsWith('/api/admin/schools?page=1')
        ? Response.json({
            items: [
              {
                institution: institution(),
                summary: {
                  contractStatus: 'ativo',
                  seats: 88,
                  seatsUsed: 12,
                  openCharges: 1,
                  openChargesCents: MES_88,
                  overdueCharges: 1,
                },
              },
              {
                institution: institution({
                  id: 'b',
                  name: 'Colégio Jacarandá',
                  unitName: null,
                  status: 'preparando',
                }),
                summary: null,
              },
            ],
            total: 2,
            page: 1,
            pageSize: 20,
          })
        : undefined,
    )
    const { root } = await mount(<SchoolsClient currentRole="admin" />)
    try {
      expect(document.querySelector('h1')?.textContent).toBe('Escolas')
      const heads = [...document.querySelectorAll('thead th')].map((th) => th.textContent)
      expect(heads).toEqual(['Escola', 'Situação', 'Vagas em uso', 'Cobranças em aberto'])
      const rows = [...document.querySelectorAll('tbody tr')].map((tr) => tr.textContent ?? '')
      expect(rows[0]).toContain('Unidade Centro')
      expect(rows[0]).toContain('Em uso')
      expect(rows[0]).toContain('Contrato: Em vigor')
      expect(rows[0]).toContain('12 de 88')
      expect(rows[0]).toContain('1 em aberto, R$ 10.992,00 (1 vencida)')
      expect(rows[1]).toContain('Sem nome de unidade')
      expect(rows[1]).toContain('Preparando')
      expect(rows[1]).toContain('Não carregou')
      expect(byText('button', 'Nova escola').length).toBe(1)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a equipe lê sem o botão; Nova escola cria com a unidade e abre a escola', async () => {
    mockFetch((call) => {
      if (call.url.startsWith('/api/admin/schools?page='))
        return Response.json({ items: [], total: 0, page: 1, pageSize: 20 })
      if (call.url === '/api/admin/schools' && call.method === 'POST')
        return Response.json({ institution: institution() }, { status: 201 })
      return undefined
    })
    const staff = await mount(<SchoolsClient currentRole="staff" />)
    expect(text()).toContain('Só leitura.')
    expect(byText('button', 'Nova escola').length).toBe(0)
    expect(text()).toContain('Nenhuma escola ainda')
    await act(async () => staff.root.unmount())
    document.body.innerHTML = ''

    const { root } = await mount(<SchoolsClient currentRole="admin" />)
    try {
      await click(byText('button', 'Nova escola')[0])
      await submit(document.querySelector('form[aria-labelledby="nova-escola"]'))
      expect(text()).toContain('Escreva o nome da escola')
      expect(posts('/api/admin/schools')).toEqual([])
      await setValue(document.querySelector('#escola-nome'), '  Escola Ipê Amarelo ')
      await setValue(document.querySelector('#escola-unidade'), 'Unidade Centro')
      await submit(document.querySelector('form[aria-labelledby="nova-escola"]'))
      expect(posts('/api/admin/schools')).toEqual([
        { name: 'Escola Ipê Amarelo', unitName: 'Unidade Centro', document: null },
      ])
      expect(pushed).toEqual([`/admin/escolas/${ID}`])
    } finally {
      await act(async () => root.unmount())
    }
  })
})

describe('Escolas: o contrato', () => {
  test('o rascunho mostra o preço do mês do core enquanto digita e cria com os campos certos', async () => {
    let current = school()
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return Response.json({ institution: institution(), school: current })
      if (call.url === `/api/admin/schools/${ID}/contracts` && call.method === 'POST') {
        current = school({ contracts: [contractView({ status: 'rascunho' })] })
        return Response.json({ contract: contractView({ status: 'rascunho' }) }, { status: 201 })
      }
      return undefined
    })
    const { root } = await mount(<SchoolDetailClient schoolId={ID} currentRole="admin" />)
    try {
      expect(text()).toContain('Esta escola ainda não tem contrato.')
      const valor = () => document.querySelector('[data-testid="valor-do-mes"]')?.textContent
      // O padrão é o mínimo: 20 vagas da primeira faixa.
      expect(valor()).toBe('R$ 2.980,00')
      await setValue(document.querySelector('#contrato-vagas'), '88')
      expect(valor()).toBe('R$ 10.992,00')
      expect(text()).toContain('20 vagas × R$ 149,00 (1ª a 20ª)')
      expect(text()).toContain('30 vagas × R$ 129,00 (21ª a 50ª)')
      expect(text()).toContain('38 vagas × R$ 109,00 (51ª a 100ª)')
      expect(text()).toContain('A partir da 101ª vaga, cada vaga nova sai por R$ 89,00.')
      // Abaixo do mínimo: a frase da régua, sem ir ao servidor.
      await setValue(document.querySelector('#contrato-vagas'), '19')
      await submit(document.querySelector('form[aria-label="Novo contrato"]'))
      expect(text()).toContain('O plano vai de 20 a 5.000 vagas.')
      expect(posts('/contracts')).toEqual([])
      await setValue(document.querySelector('#contrato-vagas'), '88')
      await setValue(document.querySelector('#contrato-professores'), '3')
      await setValue(document.querySelector('#contrato-comeco'), '2030-02-01')
      await setValue(document.querySelector('#contrato-fim'), '2030-12-31')
      await submit(document.querySelector('form[aria-label="Novo contrato"]'))
      expect(posts(`/api/admin/schools/${ID}/contracts`)).toEqual([
        {
          seats: 88,
          maxTeachers: 3,
          startsOn: '2030-02-01',
          implantationCents: 149_000,
          endsOn: '2030-12-31',
        },
      ])
      // A página lê de novo: o rascunho aparece com o preço do mês e as ações.
      expect(text()).toContain('Rascunho')
      expect(text()).toContain('88 vagas e até 4 professores')
      expect(byText('button', 'Ativar o contrato').length).toBe(1)
      expect(byText('button', 'Descartar o rascunho').length).toBe(1)
      expect(text()).toContain('O rascunho ainda não dá acesso a ninguém.')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('em vigor: vagas usadas e contratadas, professores, vigência, aviso de 90 dias e a Biblioteca', async () => {
    mockFetch((call) =>
      call.url === `/api/admin/schools/${ID}` && call.method === 'GET'
        ? Response.json({
            institution: institution(),
            school: school({
              contracts: [
                contractView({
                  modules: [
                    { module: 'biblioteca_escolar', allClasses: false, classIds: ['a', 'b'] },
                  ],
                }),
              ],
              seatsUsed: 86,
              teachers: { active: 3, invited: 1 },
              classes: [
                {
                  id: 'a',
                  schoolYearId: 'y',
                  schoolYearLabel: '2030',
                  schoolYearStatus: 'ativo',
                  name: '5º A',
                  grade: 'ef5',
                  status: 'ativa',
                  students: 22,
                },
                {
                  id: 'b',
                  schoolYearId: 'y',
                  schoolYearLabel: '2030',
                  schoolYearStatus: 'ativo',
                  name: '5º B',
                  grade: 'ef5',
                  status: 'ativa',
                  students: 22,
                },
              ],
            }),
          })
        : undefined,
    )
    const { root } = await mount(<SchoolDetailClient schoolId={ID} currentRole="staff" />)
    try {
      expect(text()).toContain('Só leitura.')
      expect(text()).toContain('Em vigor')
      expect(text()).toContain('86 de 88')
      expect(text()).toContain('3 de 4, mais 1 convite em aberto')
      expect(text()).toContain('01/02/2030 a 31/12/2030')
      expect(text()).toContain('90 dias')
      expect(text()).toContain('12.345.678/0001-90')
      expect(byText('button', 'Mudar vagas, professores e fim').length).toBe(0)
      await click(byText('[role="tab"]', 'Bibliotecas')[0])
      expect(text()).toContain('Contratada')
      expect(text()).toContain('44 alunos do 5º A e do 5º B')
    } finally {
      await act(async () => root.unmount())
    }
  })
})

describe('Escolas: as cobranças', () => {
  test('registra a cobrança do mês com o valor do contrato e o Pix colado', async () => {
    const charge: SchoolChargeView = {
      id: '5b6c7d8e-9f0a-4b1c-8d2e-3f4a5b6c7d8e',
      contractId: CONTRACT,
      kind: 'mensal',
      month: '2030-02',
      seats: 88,
      amountCents: MES_88,
      dueOn: '2030-02-10',
      status: 'aberta',
      pixText: 'PIX-COPIA-E-COLA',
      invoiceStorageKey: null,
      paidAt: null,
      createdBy: 'u1',
      createdAt: '2026-12-05T12:00:00.000Z',
      updatedAt: '2026-12-05T12:00:00.000Z',
    }
    let current = school({ contracts: [contractView()], seatsUsed: 12 })
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return Response.json({ institution: institution(), school: current })
      if (call.url === `/api/admin/schools/${ID}/contracts/${CONTRACT}/charges`) {
        current = { ...current, charges: [charge] }
        return Response.json({ charge }, { status: 201 })
      }
      return undefined
    })
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="cobrancas" />,
    )
    try {
      expect(text()).toContain('Nenhuma cobrança registrada ainda.')
      const valor = () => document.querySelector('[data-testid="valor-da-cobranca"]')?.textContent
      expect(valor()).toBe('R$ 10.992,00')
      expect(text()).toContain('88 vagas, pelas faixas do contrato')
      await setValue(document.querySelector('#cobranca-tipo'), 'implantacao')
      expect(valor()).toBe('R$ 1.490,00')
      await setValue(document.querySelector('#cobranca-tipo'), 'mensal')
      await setValue(document.querySelector('#cobranca-pix'), '  PIX-COPIA-E-COLA ')
      await submit(document.querySelector('form[aria-label="Nova cobrança"]'))
      // O mês sugerido é o primeiro da vigência (o contrato começa em 2030).
      expect(posts(`/contracts/${CONTRACT}/charges`)).toEqual([
        { kind: 'mensal', month: '2030-02', pixText: 'PIX-COPIA-E-COLA' },
      ])
      const row = document.querySelector('tbody tr')?.textContent ?? ''
      expect(row).toContain('Fevereiro de 2030')
      expect(row).toContain('88 vagas')
      expect(row).toContain('R$ 10.992,00')
      expect(row).toContain('Em aberto, vence em 10/02/2030')
      expect(row).toContain('Pix colado')
      expect(row).toContain('Sem nota')
      expect(byText('button', 'Marcar como paga').length).toBe(1)
      expect(byText('button', 'Enviar a nota').length).toBe(1)
      // A cobrança em aberto aparece no número do topo.
      expect(text()).toContain('Cobranças em aberto')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('sem contrato em vigor não há cobrança: o rascunho pede para ativar antes', async () => {
    mockFetch((call) =>
      call.method === 'GET'
        ? Response.json({
            institution: institution(),
            school: school({ contracts: [contractView({ status: 'rascunho' })] }),
          })
        : undefined,
    )
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="cobrancas" />,
    )
    try {
      expect(text()).toContain('O contrato ainda é um rascunho. Ative o contrato antes de cobrar.')
      expect(document.querySelector('form[aria-label="Nova cobrança"]') === null).toBe(true)
    } finally {
      await act(async () => root.unmount())
    }
  })
})

describe('Escolas: a gestão', () => {
  const person = (over: Partial<InstitutionPersonView>): InstitutionPersonView => ({
    invitationId: INV,
    email: 'renata.souza@ipeamarelo.edu.br',
    role: 'gestao',
    status: 'pending',
    userId: null,
    name: null,
    invitedAt: '2026-12-04T12:00:00.000Z',
    expiresAt: '2026-12-18T12:00:00.000Z',
    acceptedAt: null,
    endedAt: null,
    ...over,
  })

  test('convida a gestão por e-mail; o convite que já existe oferece Reenviar', async () => {
    let people: InstitutionPersonView[] = []
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return Response.json({ institution: institution(), school: school() })
      if (call.url === `/api/admin/schools/${ID}/people`) return Response.json({ people })
      if (call.url === `/api/admin/schools/${ID}/invitations`) {
        const body = call.body as { email: string }
        if (people.some((p) => p.email === body.email))
          return Response.json(
            { error: { code: 'INVITATION_EXISTS', message: 'Convite pendente.' } },
            { status: 409 },
          )
        people = [person({ email: body.email })]
        return Response.json({ person: people[0], emailSent: true }, { status: 201 })
      }
      if (call.url === `/api/admin/schools/${ID}/invitations/${INV}/resend`)
        return Response.json({ person: people[0], emailSent: true })
      return undefined
    })
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="gestao" />,
    )
    try {
      expect(text()).toContain('Ninguém convidado ainda.')
      const form = () => document.querySelector('form[aria-label="Convidar a gestão"]')
      await setValue(document.querySelector('#escola-convite-email'), 'renata')
      await submit(form())
      expect(text()).toContain('Digite o e-mail completo')
      expect(posts('/invitations')).toEqual([])
      await setValue(
        document.querySelector('#escola-convite-email'),
        ' Renata.Souza@IpeAmarelo.edu.br ',
      )
      await submit(form())
      expect(posts(`/api/admin/schools/${ID}/invitations`)).toEqual([
        { email: 'renata.souza@ipeamarelo.edu.br' },
      ])
      const row = document.querySelector('tbody tr')?.textContent ?? ''
      expect(row).toContain('renata.souza@ipeamarelo.edu.br')
      expect(row).toContain('Gestão')
      expect(row).toContain('Convite enviado, vale até 18/12/2026')
      // O mesmo e-mail de novo: o recado do convite que existe, com o Reenviar.
      await setValue(
        document.querySelector('#escola-convite-email'),
        'renata.souza@ipeamarelo.edu.br',
      )
      await submit(form())
      expect(document.querySelector('[role="alert"]')?.textContent ?? '').toContain(
        'Já existe um convite para este e-mail nesta escola.',
      )
      await click(byText('button', 'Reenviar o convite')[0])
      expect(posts(`/invitations/${INV}/resend`).length).toBe(1)
      expect(document.querySelector('[role="alert"]') === null).toBe(true)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a situação de cada pessoa em texto: aceita e ativa, retirada e convite cancelado', async () => {
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return Response.json({ institution: institution(), school: school() })
      if (call.url === `/api/admin/schools/${ID}/people`)
        return Response.json({
          people: [
            person({
              status: 'active',
              name: 'Renata Souza',
              userId: 'u2',
              acceptedAt: '2026-12-05T12:00:00.000Z',
            }),
            person({
              invitationId: 'x2',
              email: 'carla@ipe.edu.br',
              role: 'coordenacao',
              status: 'ended',
              endedAt: '2026-12-06T12:00:00.000Z',
            }),
            person({ invitationId: 'x3', email: 'beatriz@ipe.edu.br', status: 'revoked' }),
          ],
        })
      return undefined
    })
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="gestao" />,
    )
    try {
      const rows = [...document.querySelectorAll('tbody tr')].map((tr) => tr.textContent ?? '')
      expect(rows[0]).toContain('Ativa, aceitou em 05/12/2026')
      expect(rows[0]).toContain('Retirar')
      expect(rows[1]).toContain('Coordenação')
      expect(rows[1]).toContain('Retirada, em 06/12/2026')
      expect(rows[2]).toContain('Convite cancelado')
      expect(byText('button', 'Reenviar').length).toBe(0)
    } finally {
      await act(async () => root.unmount())
    }
  })
})
