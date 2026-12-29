import { afterAll, afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type {
  InstitutionPersonView,
  SchoolAdminClassView,
  SchoolAdminView,
  SchoolChargeView,
  SchoolContractView,
  SchoolImplantationStepView,
} from '@sistemazero/core/institutions'
import { SCHOOL_PRICE_BANDS, schoolMonthlyPrice } from '@sistemazero/core/school-pricing'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

const pushed: string[] = []
const replaced: string[] = []
const nextNavigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nextNavigation,
  useRouter: () => ({
    back: () => {},
    forward: () => {},
    prefetch: () => {},
    push: (href: string) => pushed.push(href),
    refresh: () => {},
    replace: (href: string) => replaced.push(href),
  }),
}))

// O envio da nota: o seletor de arquivo de verdade sobe no R2 (XHR); aqui um botão entrega o
// arquivo que o teste escolheu, como o `FileUploader` entrega depois do upload.
type Uploaded = { url: string; fileType: string; sizeBytes: number; filename: string }
let nextUpload: Uploaded | null = null
const originalUploader = { ...(await import('../src/components/media/file-uploader')) }
mock.module('../src/components/media/file-uploader', () => ({
  ...originalUploader,
  FileUploader: ({
    onUploaded,
    label,
  }: {
    onUploaded: (file: Uploaded) => void
    label?: string
  }) => (
    <button type="button" onClick={() => nextUpload && onUploaded(nextUpload)}>
      {label}
    </button>
  ),
}))
afterAll(() => mock.module('../src/components/media/file-uploader', () => originalUploader))

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { toast } = await import('sonner')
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
/** Os botões com este texto, cada um apagado ou não (o botão de só leitura aparece apagado). */
const disabledOf = (label: string) =>
  byText('button', label).map((el) => (el as HTMLButtonElement).disabled)
const detailReads = () =>
  calls.filter((c) => c.method === 'GET' && c.url === `/api/admin/schools/${ID}`).length

beforeEach(() => {
  pushed.length = 0
  replaced.length = 0
  nextUpload = null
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
    // Revisão do G: o botão fica apagado, não some (a faixa explica quem muda).
    expect(byText('button', 'Nova escola').map((b) => (b as HTMLButtonElement).disabled)).toEqual([
      true,
    ])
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
      expect(disabledOf('Mudar vagas, professores e fim')).toEqual([true])
      expect(disabledOf('Mudar nome e unidade')).toEqual([true])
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

describe('Escolas: revisão do G', () => {
  const openCharge: SchoolChargeView = {
    id: '5b6c7d8e-9f0a-4b1c-8d2e-3f4a5b6c7d8e',
    contractId: CONTRACT,
    kind: 'mensal',
    month: '2030-02',
    seats: 88,
    amountCents: MES_88,
    dueOn: '2030-02-10',
    status: 'aberta',
    pixText: null,
    invoiceStorageKey: null,
    paidAt: null,
    createdBy: 'u1',
    createdAt: '2026-12-05T12:00:00.000Z',
    updatedAt: '2026-12-05T12:00:00.000Z',
  }
  const step: SchoolImplantationStepView = {
    id: '6c7d8e9f-0a1b-4c2d-8e3f-4a5b6c7d8e9f',
    contractId: CONTRACT,
    kind: 'passo',
    title: 'Criar as turmas',
    detail: null,
    scheduledAt: null,
    doneAt: null,
    sort: 0,
  }
  const turma = (
    id: string,
    name: string,
    over: Partial<SchoolAdminClassView> = {},
  ): SchoolAdminClassView => ({
    id,
    schoolYearId: 'y30',
    schoolYearLabel: '2030',
    schoolYearStatus: 'ativo',
    name,
    grade: 'ef5',
    status: 'ativa',
    students: 20,
    ...over,
  })
  const person = (over: Partial<InstitutionPersonView>): InstitutionPersonView => ({
    invitationId: INV,
    email: 'renata.souza@ipeamarelo.edu.br',
    role: 'gestao',
    status: 'active',
    userId: 'u2',
    name: 'Renata Souza',
    invitedAt: '2026-12-04T12:00:00.000Z',
    expiresAt: '2026-12-18T12:00:00.000Z',
    acceptedAt: '2026-12-05T12:00:00.000Z',
    endedAt: null,
    ...over,
  })

  test('a nota fiscal só PDF: outro tipo é recusado com a frase e nada vai à cobrança', async () => {
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return Response.json({
          institution: institution(),
          school: school({ contracts: [contractView()], charges: [openCharge] }),
        })
      if (call.url === `/api/admin/schools/${ID}/charges/${openCharge.id}`)
        return Response.json({ charge: openCharge })
      return undefined
    })
    const errors: string[] = []
    const originalError = toast.error
    toast.error = ((message: string) => {
      errors.push(message)
      return 0
    }) as typeof toast.error
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="cobrancas" />,
    )
    try {
      await click(byText('button', 'Enviar a nota')[0])
      nextUpload = {
        url: 'r2priv:admin/attachments/nota.png',
        fileType: 'image/png',
        sizeBytes: 10,
        filename: 'nota.png',
      }
      await click(byText('button', 'Escolher o PDF da nota')[0])
      expect(errors).toEqual([
        'A nota fiscal precisa ser um arquivo PDF. Escolha o PDF da nota e envie de novo.',
      ])
      expect(posts(`/charges/${openCharge.id}`)).toEqual([])
      // O PDF de verdade vai para a cobrança com a chave sem o `r2priv:`.
      await click(byText('button', 'Enviar a nota')[0])
      nextUpload = {
        url: 'r2priv:admin/attachments/nota.pdf',
        fileType: 'application/pdf',
        sizeBytes: 10,
        filename: 'nota.pdf',
      }
      await click(byText('button', 'Escolher o PDF da nota')[0])
      expect(posts(`/charges/${openCharge.id}`)).toEqual([
        { invoiceStorageKey: 'admin/attachments/nota.pdf' },
      ])
      expect(errors.length).toBe(1)
    } finally {
      toast.error = originalError
      await act(async () => root.unmount())
    }
  })

  test('as turmas escondidas (encerrada ou de ano encerrado) não ficam na escolha nem voltam ao salvar', async () => {
    const quintoA = '0a1b2c3d-0000-4000-8000-00000000000a'
    const quintoB = '0a1b2c3d-0000-4000-8000-00000000000b'
    const quartoA = '0a1b2c3d-0000-4000-8000-00000000000c'
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return Response.json({
          institution: institution(),
          school: school({
            contracts: [
              contractView({
                modules: [
                  {
                    module: 'biblioteca_escolar',
                    allClasses: false,
                    classIds: [quintoA, quintoB, quartoA],
                  },
                ],
              }),
            ],
            classes: [
              turma(quintoA, '5º A'),
              turma(quintoB, '5º B', { status: 'encerrada' }),
              turma(quartoA, '4º A', {
                schoolYearId: 'y29',
                schoolYearLabel: '2029',
                schoolYearStatus: 'encerrado',
              }),
            ],
          }),
        })
      if (call.url.endsWith(`/contracts/${CONTRACT}/modules`)) return Response.json({ modules: [] })
      return undefined
    })
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="bibliotecas" />,
    )
    try {
      await click(byText('button', 'Mudar as bibliotecas')[0])
      const boxes = () => [...document.querySelectorAll('input[type="checkbox"]')]
      expect(boxes().map((b) => b.parentElement?.textContent?.trim())).toEqual(['5º A (20 alunos)'])
      expect(boxes().map((b) => (b as HTMLInputElement).checked)).toEqual([true])
      // Desmarcar a única visível deixa a escolha vazia: as escondidas não contam nem passam.
      await click(boxes()[0])
      const form = () => document.querySelector('form[aria-label="Bibliotecas do contrato"]')
      await submit(form())
      expect(text()).toContain('Escolha pelo menos uma turma, ou marque todas as turmas.')
      expect(posts('/modules')).toEqual([])
      await click(boxes()[0])
      await submit(form())
      expect(posts(`/contracts/${CONTRACT}/modules`)).toEqual([
        { modules: [{ module: 'biblioteca_escolar', allClasses: false, classIds: [quintoA] }] },
      ])
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('Cancelar não deixa sobra: o formulário abre de novo com o que está salvo', async () => {
    const quintoA = '0a1b2c3d-0000-4000-8000-00000000000a'
    mockFetch((call) =>
      call.url === `/api/admin/schools/${ID}` && call.method === 'GET'
        ? Response.json({
            institution: institution(),
            school: school({
              contracts: [
                contractView({
                  modules: [
                    { module: 'biblioteca_escolar', allClasses: false, classIds: [quintoA] },
                  ],
                }),
              ],
              classes: [turma(quintoA, '5º A')],
            }),
          })
        : undefined,
    )
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="bibliotecas" />,
    )
    try {
      const radio = (value: string) =>
        document.querySelector(`input[name="biblioteca"][value="${value}"]`) as HTMLInputElement
      await click(byText('button', 'Mudar as bibliotecas')[0])
      expect(radio('some').checked).toBe(true)
      await click(radio('none'))
      expect(radio('none').checked).toBe(true)
      await click(byText('button', 'Cancelar')[0])
      await click(byText('button', 'Mudar as bibliotecas')[0])
      expect([radio('some').checked, radio('none').checked]).toEqual([true, false])
      const box = document.querySelector('input[type="checkbox"]') as HTMLInputElement | null
      expect(box?.checked).toBe(true)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a leitura que falha depois de uma mudança aparece na tela, com o carregar de novo', async () => {
    let fail = false
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return fail
          ? Response.json({ error: { code: 'UPSTREAM_ERROR', message: 'fora' } }, { status: 503 })
          : Response.json({
              institution: institution(),
              school: school({ contracts: [contractView()], steps: [step] }),
            })
      if (call.url === `/api/admin/schools/${ID}/steps/${step.id}`) {
        fail = true
        return Response.json({ step: { ...step, doneAt: '2026-12-05T12:00:00.000Z' } })
      }
      return undefined
    })
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="implantacao" />,
    )
    try {
      expect(document.querySelector('[role="alert"]') === null).toBe(true)
      await click(byText('button', 'Marcar como feito')[0])
      const alert = document.querySelector('[role="alert"]')?.textContent ?? ''
      expect(alert).toContain('A escola não carregou de novo depois da mudança')
      expect(alert).toContain('O serviço não respondeu agora.')
      // A página continua com o que tinha (sem trocar pela tela de erro inteira).
      expect(text()).toContain('Passos e encontros')
      fail = false
      await click(byText('button', 'Carregar de novo')[0])
      expect(document.querySelector('[role="alert"]') === null).toBe(true)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('convidar e retirar leem a escola de novo (as contagens do topo e do Contrato)', async () => {
    let people: InstitutionPersonView[] = [person({})]
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return Response.json({ institution: institution(), school: school() })
      if (call.url === `/api/admin/schools/${ID}/people`) return Response.json({ people })
      if (call.url === `/api/admin/schools/${ID}/invitations`) {
        const invited = person({
          invitationId: 'x9',
          email: 'nova@ipe.edu.br',
          status: 'pending',
          userId: null,
          name: null,
          acceptedAt: null,
        })
        people = [...people, invited]
        return Response.json({ person: invited, emailSent: true }, { status: 201 })
      }
      if (call.url === `/api/admin/schools/${ID}/invitations/${INV}/revoke`) {
        people = people.map((p) => (p.invitationId === INV ? { ...p, status: 'ended' } : p))
        return Response.json({ person: people[0] })
      }
      return undefined
    })
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="gestao" />,
    )
    try {
      expect(detailReads()).toBe(1)
      await setValue(document.querySelector('#escola-convite-email'), 'nova@ipe.edu.br')
      await submit(document.querySelector('form[aria-label="Convidar a gestão"]'))
      expect(posts('/invitations').length).toBe(1)
      expect(detailReads()).toBe(2)
      await click(byText('button', 'Retirar')[0])
      const confirmar = [...document.querySelectorAll('[role="dialog"] button')].find(
        (b) => b.textContent?.trim() === 'Retirar',
      )
      await click(confirmar)
      expect(posts(`/invitations/${INV}/revoke`).length).toBe(1)
      expect(detailReads()).toBe(3)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('trocar de aba escreve ?aba= no endereço e guarda os outros parâmetros', async () => {
    const happy = (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM
    const before = window.location.href
    happy.setURL(`http://localhost/admin/escolas/${ID}?origem=lista`)
    mockFetch((call) =>
      call.url === `/api/admin/schools/${ID}` && call.method === 'GET'
        ? Response.json({ institution: institution(), school: school() })
        : undefined,
    )
    const { root } = await mount(<SchoolDetailClient schoolId={ID} currentRole="admin" />)
    try {
      await click(byText('[role="tab"]', 'Gestão')[0])
      await click(byText('[role="tab"]', 'Cobranças')[0])
      expect(replaced).toEqual([
        `/admin/escolas/${ID}?origem=lista&aba=gestao`,
        `/admin/escolas/${ID}?origem=lista&aba=cobrancas`,
      ])
      expect(text()).toContain('Esta escola ainda não tem contrato para cobrar.')
    } finally {
      await act(async () => root.unmount())
      happy.setURL(before)
    }
  })

  test('só leitura: os botões de cada aba ficam apagados, não somem', async () => {
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return Response.json({
          institution: institution(),
          school: school({
            contracts: [contractView({ status: 'rascunho' })],
            charges: [],
            steps: [step],
          }),
        })
      if (call.url === `/api/admin/schools/${ID}/people`)
        return Response.json({ people: [person({})] })
      return undefined
    })
    const { root } = await mount(<SchoolDetailClient schoolId={ID} currentRole="staff" />)
    try {
      expect(text()).toContain('Só leitura.')
      expect(disabledOf('Mudar nome e unidade')).toEqual([true])
      expect(disabledOf('Mudar o rascunho')).toEqual([true])
      expect(disabledOf('Ativar o contrato')).toEqual([true])
      expect(disabledOf('Descartar o rascunho')).toEqual([true])
      await click(byText('[role="tab"]', 'Bibliotecas')[0])
      expect(disabledOf('Mudar as bibliotecas')).toEqual([true])
      await click(byText('[role="tab"]', 'Implantação')[0])
      expect(disabledOf('Marcar como feito')).toEqual([true])
      expect(disabledOf('Apagar')).toEqual([true])
      const stepForm = document.querySelector('form[aria-label="Novo passo"] fieldset')
      expect((stepForm as HTMLFieldSetElement | null)?.disabled).toBe(true)
      await click(byText('[role="tab"]', 'Gestão')[0])
      expect(disabledOf('Retirar')).toEqual([true])
      const inviteForm = document.querySelector('form[aria-label="Convidar a gestão"] fieldset')
      expect((inviteForm as HTMLFieldSetElement | null)?.disabled).toBe(true)
      await click(byText('[role="tab"]', 'Encerramento')[0])
      expect(disabledOf('Salvar a situação')).toEqual([true])
      expect(calls.filter((c) => c.method !== 'GET').length).toBe(0)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('só leitura: o contrato em vigor mostra as ações apagadas, também nas cobranças e no encerramento', async () => {
    mockFetch((call) =>
      call.url === `/api/admin/schools/${ID}` && call.method === 'GET'
        ? Response.json({
            institution: institution(),
            school: school({ contracts: [contractView()], charges: [openCharge] }),
          })
        : undefined,
    )
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="staff" initialTab="cobrancas" />,
    )
    try {
      const chargeForm = document.querySelector('form[aria-label="Nova cobrança"] fieldset')
      expect((chargeForm as HTMLFieldSetElement | null)?.disabled).toBe(true)
      expect(disabledOf('Colar o Pix')).toEqual([true])
      expect(disabledOf('Enviar a nota')).toEqual([true])
      expect(disabledOf('Marcar como paga')).toEqual([true])
      expect(disabledOf('Cancelar')).toEqual([true])
      await click(byText('[role="tab"]', 'Encerramento')[0])
      expect(disabledOf('Dar o aviso')).toEqual([true])
      expect(disabledOf('Encerrar o contrato')).toEqual([true])
    } finally {
      await act(async () => root.unmount())
    }
  })
})

describe('Escolas: as oficinas do contrato', () => {
  const limites = {
    educatorsPerUnit: 2,
    simultaneousRooms: 1,
    formats: ['onsite' as const],
    studentsPerEncounter: 30,
    endsOn: null,
  }
  const comBiblioteca = (oficinas: boolean) =>
    contractView({
      modules: [
        { module: 'biblioteca_escolar', allClasses: true, classIds: [] },
        ...(oficinas
          ? [
              {
                module: 'oficinas' as const,
                allClasses: true,
                classIds: [],
                workshopLimits: limites,
              },
            ]
          : []),
      ],
    })

  test('incluir as oficinas confere os limites na tela e salva sem apagar a biblioteca', async () => {
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return Response.json({
          institution: institution(),
          school: school({ contracts: [comBiblioteca(false)] }),
        })
      if (call.url.endsWith(`/contracts/${CONTRACT}/modules`)) return Response.json({ modules: [] })
      return undefined
    })
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="oficinas" />,
    )
    try {
      expect(text()).toContain('Não contratadas')
      await click(byText('button', 'Incluir as oficinas')[0])
      const caixa = (rotulo: string) =>
        [...document.querySelectorAll('label')]
          .find((label) => label.textContent?.includes(rotulo))
          ?.querySelector('input') ?? undefined
      await click(caixa('Incluir as Oficinas no contrato'))
      const numeros = () => [...document.querySelectorAll('input[type="number"]')]
      // Grupo guiado sozinho recebe até 8: 30 alunos é recusado na tela, sem chamar o servidor.
      await click(caixa('Presencial'))
      await click(caixa('Grupo guiado online'))
      await submit(document.querySelector('form'))
      expect(text()).toContain('Os formatos escolhidos recebem até 8 alunos por encontro.')
      expect(posts('/modules')).toEqual([])
      await click(caixa('Grupo guiado online'))
      await click(caixa('Sala de aula online'))
      await setValue(numeros()[0] ?? null, '4')
      await setValue(numeros()[1] ?? null, '40')
      await submit(document.querySelector('form'))
      expect(posts(`/contracts/${CONTRACT}/modules`)).toEqual([
        {
          modules: [
            { module: 'biblioteca_escolar', allClasses: true, classIds: [] },
            {
              module: 'oficinas',
              allClasses: true,
              classIds: [],
              workshopLimits: {
                educatorsPerUnit: 4,
                simultaneousRooms: 1,
                formats: ['classroom'],
                studentsPerEncounter: 40,
                endsOn: null,
              },
            },
          ],
        },
      ])
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('salvar a biblioteca mantém as oficinas como estão', async () => {
    mockFetch((call) => {
      if (call.url === `/api/admin/schools/${ID}` && call.method === 'GET')
        return Response.json({
          institution: institution(),
          school: school({ contracts: [comBiblioteca(true)] }),
        })
      if (call.url.endsWith(`/contracts/${CONTRACT}/modules`)) return Response.json({ modules: [] })
      return undefined
    })
    const { root } = await mount(
      <SchoolDetailClient schoolId={ID} currentRole="admin" initialTab="bibliotecas" />,
    )
    try {
      await click(byText('button', 'Mudar as bibliotecas')[0])
      await submit(document.querySelector('form[aria-label="Bibliotecas do contrato"]'))
      expect(posts(`/contracts/${CONTRACT}/modules`)).toEqual([
        {
          modules: [
            { module: 'biblioteca_escolar', allClasses: true, classIds: [] },
            { module: 'oficinas', allClasses: true, classIds: [], workshopLimits: limites },
          ],
        },
      ])
    } finally {
      await act(async () => root.unmount())
    }
  })
})
