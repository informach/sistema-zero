import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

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
const { InstitutionsClient } = await import('../src/app/admin/instituicoes/institutions-client')
const { InstitutionDetailClient } = await import(
  '../src/app/admin/instituicoes/[id]/institution-detail-client'
)

/**
 * As telas de Instituições do Admin (Famílias e Escolas, lote 11): a lista com o filtro (A1), a
 * "Nova instituição" que cria e convida (com o caso do convite que falha) e a página da instituição
 * com pessoas, códigos e entradas da equipe.
 */

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const INV_PENDING = '11111111-1111-4111-8111-111111111111'
const INV_ACTIVE = '22222222-2222-4222-8222-222222222222'
const INV_EXPIRED = '33333333-3333-4333-8333-333333333333'

const institution = (over: Record<string, unknown> = {}) => ({
  id: ID,
  kind: 'escola',
  name: 'Colégio Araucária',
  slug: 'colegio-araucaria',
  contractModes: ['grade', 'codigo'],
  status: 'em_uso',
  document: '11222333000181',
  createdAt: '2026-11-28T12:00:00.000Z',
  updatedAt: '2026-11-28T12:00:00.000Z',
  ...over,
})

const detail = (over: Record<string, unknown> = {}) => ({
  ...institution(),
  codes: [
    { id: 'c1', code: 'ARAUCARIA-K7P2', status: 'active', createdAt: '2026-11-28T12:00:00Z' },
  ],
  pendingInvitations: 1,
  staffEntries: [
    {
      id: 'e1',
      actorId: 'u1',
      actorName: 'Marina',
      reason: 'A gestora pediu ajuda para montar as turmas.',
      createdAt: '2026-11-28T13:00:00.000Z',
    },
  ],
  ...over,
})

const person = (over: Record<string, unknown>) => ({
  invitationId: INV_PENDING,
  email: 'renata@araucaria.edu.br',
  role: 'professor',
  status: 'pending',
  userId: null,
  name: null,
  invitedAt: '2026-11-28T12:00:00.000Z',
  expiresAt: '2026-12-12T12:00:00.000Z',
  acceptedAt: null,
  endedAt: null,
  ...over,
})

const PEOPLE = [
  person({}),
  person({
    invitationId: INV_ACTIVE,
    email: 'marta@araucaria.edu.br',
    role: 'gestao',
    status: 'active',
    userId: 'u2',
    name: 'Marta',
    acceptedAt: '2026-11-28T14:00:00.000Z',
  }),
  person({ invitationId: INV_EXPIRED, email: 'caio@araucaria.edu.br', status: 'expired' }),
]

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
const buttons = (label: string, scope: ParentNode = document) =>
  [...scope.querySelectorAll('button')].filter((b) => b.textContent?.trim() === label)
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
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value)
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

beforeEach(() => {
  pushed.length = 0
})
afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Escolas e parceiras (lista)', () => {
  test('título, subtítulo, colunas com os rótulos do vocabulário e o filtro por tipo', async () => {
    mockFetch((call) =>
      call.url.startsWith('/api/admin/institutions')
        ? Response.json({
            items: call.url.includes('kind=clinica')
              ? [
                  institution({
                    id: 'c',
                    kind: 'clinica',
                    name: 'Clínica Girassol',
                    contractModes: ['codigo'],
                  }),
                ]
              : [institution()],
          })
        : undefined,
    )
    const { root } = await mount(<InstitutionsClient currentRole="admin" />)
    try {
      expect(document.querySelector('h1')?.textContent).toBe('Escolas e parceiras')
      expect(text()).toContain(
        'Cada instituição tem um espaço próprio, que as outras não enxergam.',
      )
      const heads = [...document.querySelectorAll('thead th')].map((th) => th.textContent)
      expect(heads).toEqual(['Instituição', 'Tipo', 'Como contrata', 'Situação'])
      const row = document.querySelector('tbody tr')?.textContent ?? ''
      expect(row).toContain('Colégio Araucária')
      expect(row).toContain('Escola')
      expect(row).toContain('Grade, paga pela escola')
      expect(row).toContain('A família paga pelo código')
      expect(row).toContain('Em uso')
      expect(document.querySelector('tbody a')?.getAttribute('href')).toBe(
        `/admin/instituicoes/${ID}`,
      )
      expect(buttons('Todas')[0]?.getAttribute('aria-pressed')).toBe('true')

      await click(buttons('Clínicas')[0])
      expect(calls.at(-1)?.url).toBe('/api/admin/institutions?kind=clinica')
      expect(buttons('Clínicas')[0]?.getAttribute('aria-pressed')).toBe('true')
      expect(text()).toContain('Clínica Girassol')
      expect(text()).not.toContain('Colégio Araucária')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a equipe sem Admin vê a lista em só leitura, sem "Nova instituição"', async () => {
    mockFetch(() => Response.json({ items: [institution()] }))
    const { root } = await mount(<InstitutionsClient currentRole="staff" />)
    try {
      expect(text()).toContain('Só leitura.')
      expect(buttons('Nova instituição')).toHaveLength(0)
    } finally {
      await act(async () => root.unmount())
    }
  })
})

describe('Nova instituição', () => {
  async function openForm() {
    const mounted = await mount(<InstitutionsClient currentRole="admin" />)
    await click(buttons('Nova instituição')[0])
    return mounted
  }

  test('sem nome, modo e e-mail, os erros ficam nos campos e nada é enviado', async () => {
    mockFetch(() => Response.json({ items: [] }))
    const { root } = await openForm()
    try {
      const before = calls.length
      await submit(document.querySelector('form[aria-labelledby="nova-instituicao"]'))
      expect(text()).toContain('Escreva o nome, com 2 a 160 caracteres.')
      expect(text()).toContain('Marque como a instituição contrata.')
      expect(text()).toContain('Digite o e-mail completo')
      expect(calls.length).toBe(before)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('clínica: sem a grade, cria e convida a coordenação, e abre a página da instituição', async () => {
    mockFetch((call) => {
      if (call.method === 'GET') return Response.json({ items: [] })
      if (call.url === '/api/admin/institutions')
        return Response.json(
          { institution: institution({ id: ID, kind: 'clinica', name: 'Clínica Girassol' }) },
          { status: 201 },
        )
      if (call.url === `/api/admin/institutions/${ID}/invitations`)
        return Response.json(
          { person: person({ role: 'coordenacao' }), emailSent: true },
          { status: 201 },
        )
      return undefined
    })
    const { root } = await openForm()
    try {
      expect(text()).toContain(
        'A pessoa recebe um e-mail. Se já tem conta no Sistema Zero, entra com ela; se não tem, cria a senha.',
      )
      await setValue(document.querySelector('#inst-nome'), '  Clínica   Girassol ')
      await setValue(document.querySelector('#inst-tipo'), 'clinica')
      const modes = [...document.querySelectorAll('fieldset label')].map((l) => l.textContent)
      expect(modes).toEqual([
        'A família paga pelo código',
        'Vagas pagas pela instituição',
        'Programa próprio',
      ])
      expect(text()).toContain('Recebe o convite com o papel Coordenação.')
      await click(
        [...document.querySelectorAll('fieldset label')]
          .find((l) => l.textContent?.includes('A família paga pelo código'))
          ?.querySelector('input') ?? undefined,
      )
      await setValue(document.querySelector('#inst-cnpj'), '12.ABC.345/01DE-35')
      await setValue(document.querySelector('#inst-email'), ' Coordenacao@Girassol.com.br ')
      await submit(document.querySelector('form[aria-labelledby="nova-instituicao"]'))

      const posts = calls.filter((c) => c.method === 'POST')
      expect(posts).toEqual([
        {
          url: '/api/admin/institutions',
          method: 'POST',
          body: {
            kind: 'clinica',
            name: 'Clínica Girassol',
            contractModes: ['codigo'],
            document: '12.ABC.345/01DE-35',
          },
        },
        {
          url: `/api/admin/institutions/${ID}/invitations`,
          method: 'POST',
          body: { email: 'coordenacao@girassol.com.br', role: 'coordenacao' },
        },
      ])
      expect(pushed).toEqual([`/admin/instituicoes/${ID}`])
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a instituição nasce e o convite falha: o recado leva à página para convidar de novo', async () => {
    mockFetch((call) => {
      if (call.method === 'GET') return Response.json({ items: [] })
      if (call.url === '/api/admin/institutions')
        return Response.json(
          { institution: institution({ name: 'Escola Jatobá' }) },
          { status: 201 },
        )
      if (call.url.endsWith('/invitations'))
        return Response.json(
          { error: { code: 'INSTITUTION_INVALID', message: 'E-mail inválido para convite.' } },
          { status: 400 },
        )
      return undefined
    })
    const { root } = await openForm()
    try {
      await setValue(document.querySelector('#inst-nome'), 'Escola Jatobá')
      await click(document.querySelector('fieldset input[type="checkbox"]') ?? undefined)
      await setValue(document.querySelector('#inst-email'), 'direcao@jatoba.com.br')
      await submit(document.querySelector('form[aria-labelledby="nova-instituicao"]'))
      const alert = document.querySelector('[role="alert"]')?.textContent ?? ''
      expect(alert).toContain('O espaço de Escola Jatobá foi criado, mas o convite não saiu.')
      expect(alert).toContain('E-mail inválido para convite.')
      expect(alert).toContain('Abra a página da instituição para convidar de novo.')
      const link = [...document.querySelectorAll('a')].find((a) =>
        a.textContent?.includes('Abrir a página de Escola Jatobá'),
      )
      expect(link?.getAttribute('href')).toBe(`/admin/instituicoes/${ID}`)
      expect(pushed).toHaveLength(0)
      // A lista recarregou (a instituição existe).
      expect(calls.filter((c) => c.method === 'GET').length).toBeGreaterThanOrEqual(2)
    } finally {
      await act(async () => root.unmount())
    }
  })
})

describe('Página da instituição', () => {
  function detailFetch(extra?: (call: Call) => Response | undefined) {
    mockFetch((call) => {
      const custom = extra?.(call)
      if (custom) return custom
      if (call.url === `/api/admin/institutions/${ID}` && call.method === 'GET')
        return Response.json({ institution: detail() })
      if (call.url === `/api/admin/institutions/${ID}/people`)
        return Response.json({ people: PEOPLE })
      return undefined
    })
  }

  test('cabeçalho, contrato, códigos, pessoas com situação e as ações de cada uma', async () => {
    detailFetch()
    const { root } = await mount(<InstitutionDetailClient institutionId={ID} currentRole="admin" />)
    try {
      expect(document.querySelector('h1')?.textContent).toBe('Colégio Araucária')
      expect(text()).toContain('CNPJ 11.222.333/0001-81')
      expect(text()).toContain('ARAUCARIA-K7P2')
      const rows = [
        ...document.querySelectorAll('section[aria-labelledby="inst-pessoas"] tbody tr'),
      ]
      expect(rows).toHaveLength(3)
      const [pending, active, expired] = rows
      expect(pending?.textContent).toContain('Convite enviado')
      expect(pending?.textContent).toContain('Professor')
      expect(buttons('Reenviar', pending)).toHaveLength(1)
      expect(buttons('Cancelar convite', pending)).toHaveLength(1)
      expect(active?.textContent).toContain('Marta')
      expect(active?.textContent).toContain('Gestão')
      expect(active?.textContent).toContain('Ativa')
      expect(buttons('Retirar', active)).toHaveLength(1)
      expect(buttons('Reenviar', active)).toHaveLength(0)
      expect(expired?.textContent).toContain('Convite vencido')
      // O papel do convite: só os da escola.
      const roles = [...document.querySelectorAll('#inst-convite-papel option')].map(
        (o) => o.textContent,
      )
      expect(roles).toEqual(['Gestão', 'Coordenação', 'Professor'])
      expect(text()).toContain('Marina')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('convite aberto que outra aba criou: a lista é lida de novo e o recado oferece "Reenviar o convite"', async () => {
    // A página abriu sem o convite do Caio; outra pessoa da equipe convidou depois.
    let peopleReads = 0
    detailFetch((call) => {
      if (call.url === `/api/admin/institutions/${ID}/people`) {
        peopleReads += 1
        return Response.json({
          people: peopleReads === 1 ? PEOPLE.filter((p) => p.invitationId !== INV_EXPIRED) : PEOPLE,
        })
      }
      if (call.url.endsWith('/invitations') && call.method === 'POST')
        return Response.json(
          { error: { code: 'INVITATION_EXISTS', message: 'Já existe convite.' } },
          { status: 409 },
        )
      if (call.url.endsWith(`/invitations/${INV_EXPIRED}/resend`))
        return Response.json({ person: person({ invitationId: INV_EXPIRED }), emailSent: true })
      return undefined
    })
    const { root } = await mount(<InstitutionDetailClient institutionId={ID} currentRole="admin" />)
    try {
      await setValue(document.querySelector('#inst-convite-email'), 'CAIO@araucaria.edu.br')
      await submit(document.querySelector('form[aria-label="Convidar"]'))
      expect(calls.find((c) => c.url.endsWith('/invitations'))?.body).toEqual({
        email: 'caio@araucaria.edu.br',
        role: 'professor',
      })
      const alert = document.querySelector('form[aria-label="Convidar"] [role="alert"]')
      expect(alert?.textContent).toContain('Use Reenviar na lista de pessoas.')
      expect(peopleReads).toBe(2)
      await click(buttons('Reenviar o convite', alert ?? document)[0])
      expect(calls.some((c) => c.url.endsWith(`/invitations/${INV_EXPIRED}/resend`))).toBe(true)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('instituição pausada ou encerrada: convidar mostra a frase do servidor', async () => {
    detailFetch((call) =>
      call.method === 'POST' && call.url.endsWith('/invitations')
        ? Response.json(
            {
              error: {
                code: 'INSTITUTION_UNAVAILABLE',
                message: 'Esta instituição não está recebendo pessoas agora.',
              },
            },
            { status: 409 },
          )
        : undefined,
    )
    const { root } = await mount(<InstitutionDetailClient institutionId={ID} currentRole="admin" />)
    try {
      await setValue(document.querySelector('#inst-convite-email'), 'nova@araucaria.edu.br')
      await submit(document.querySelector('form[aria-label="Convidar"]'))
      const alert = document.querySelector('form[aria-label="Convidar"] [role="alert"]')
      expect(alert?.textContent).toBe('Esta instituição não está recebendo pessoas agora.')
      expect(buttons('Reenviar o convite', alert ?? document)).toHaveLength(0)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('cancelar pede confirmação e retira pelo mesmo revoke', async () => {
    detailFetch((call) =>
      call.url.includes('/revoke')
        ? Response.json({ person: person({ status: 'revoked' }) })
        : undefined,
    )
    const { root } = await mount(<InstitutionDetailClient institutionId={ID} currentRole="admin" />)
    try {
      const rows = [
        ...document.querySelectorAll('section[aria-labelledby="inst-pessoas"] tbody tr'),
      ]
      await click(buttons('Cancelar convite', rows[0])[0])
      const dialog = document.querySelector('[role="dialog"]')
      expect(dialog?.textContent).toContain(
        'O link enviado para renata@araucaria.edu.br para de valer.',
      )
      expect(calls.some((c) => c.url.includes('/revoke'))).toBe(false)
      await click(buttons('Cancelar convite', dialog ?? document)[0])
      expect(calls.filter((c) => c.url.includes('/revoke')).map((c) => c.url)).toEqual([
        `/api/admin/institutions/${ID}/invitations/${INV_PENDING}/revoke`,
      ])
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('entrar no espaço exige o motivo e diz que a entrada ficou registrada', async () => {
    detailFetch((call) =>
      call.url.endsWith('/entries')
        ? Response.json({ entry: { id: 'e2' } }, { status: 201 })
        : undefined,
    )
    const { root } = await mount(<InstitutionDetailClient institutionId={ID} currentRole="staff" />)
    try {
      // A equipe sem Admin não convida nem cria código, mas registra a entrada.
      expect(document.querySelector('form[aria-label="Convidar"]') === null).toBe(true)
      expect(document.querySelector('form[aria-label="Criar código"]') === null).toBe(true)
      const form = document.querySelector('form[aria-label="Entrar no espaço"]')
      await setValue(document.querySelector('#inst-motivo'), 'curto')
      await submit(form)
      expect(text()).toContain('Escreva o motivo da entrada, com 10 a 500 caracteres.')
      expect(calls.some((c) => c.url.endsWith('/entries'))).toBe(false)
      await setValue(
        document.querySelector('#inst-motivo'),
        '  A gestora pediu   ajuda com as turmas. ',
      )
      await submit(form)
      expect(calls.find((c) => c.url.endsWith('/entries'))?.body).toEqual({
        reason: 'A gestora pediu ajuda com as turmas.',
      })
      expect(text()).toContain('Entrada registrada.')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('trocar a situação manda só a situação e atualiza o selo', async () => {
    detailFetch((call) =>
      call.method === 'PATCH'
        ? Response.json({ institution: institution({ status: 'pausada' }) })
        : undefined,
    )
    const { root } = await mount(<InstitutionDetailClient institutionId={ID} currentRole="admin" />)
    try {
      await setValue(document.querySelector('#inst-situacao'), 'pausada')
      await flush()
      expect(calls.filter((c) => c.method === 'PATCH')).toEqual([
        { url: `/api/admin/institutions/${ID}`, method: 'PATCH', body: { status: 'pausada' } },
      ])
      expect(document.querySelector('#inst-situacao') instanceof HTMLSelectElement).toBe(true)
      expect((document.querySelector('#inst-situacao') as HTMLSelectElement).value).toBe('pausada')
      // Os códigos e as entradas continuam (o PATCH devolve a instituição sem eles).
      expect(text()).toContain('ARAUCARIA-K7P2')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('criar código vazio pede a proposta do servidor; código tomado mostra o recado', async () => {
    let attempt = 0
    detailFetch((call) => {
      if (!call.url.endsWith('/codes')) return undefined
      attempt += 1
      return attempt === 1
        ? Response.json(
            { code: { id: 'c2', code: 'ARAUCARIA-Q9W3', status: 'active', createdAt: '' } },
            { status: 201 },
          )
        : Response.json(
            { error: { code: 'INSTITUTION_CODE_TAKEN', message: 'x' } },
            { status: 409 },
          )
    })
    const { root } = await mount(<InstitutionDetailClient institutionId={ID} currentRole="admin" />)
    try {
      const form = document.querySelector('form[aria-label="Criar código"]')
      await submit(form)
      expect(calls.filter((c) => c.url.endsWith('/codes')).map((c) => c.body)).toEqual([
        { code: null },
      ])
      await setValue(document.querySelector('#inst-codigo'), 'GIRASSOL-CRIAR')
      await submit(form)
      expect(calls.filter((c) => c.url.endsWith('/codes')).at(-1)?.body).toEqual({
        code: 'GIRASSOL-CRIAR',
      })
      expect(text()).toContain('Este código já está em uso.')
    } finally {
      await act(async () => root.unmount())
    }
  })
})
