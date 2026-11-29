import { afterEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { InstitutionDetailView } from '@sistemazero/core/institutions'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

// ⚠️ Espalhe o módulo inteiro (o mock de navegação vaza entre arquivos do bun:test).
const nextNavigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nextNavigation,
  useRouter: () => ({
    back: () => {},
    forward: () => {},
    prefetch: () => {},
    push: () => {},
    refresh: () => {},
    replace: () => {},
  }),
}))

const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { InstitutionCourtesy } = await import(
  '../src/app/admin/instituicoes/[id]/institution-courtesy'
)
const { InstitutionDetailClient } = await import(
  '../src/app/admin/instituicoes/[id]/institution-detail-client'
)

/**
 * O bloco "Plano de cortesia" na página da instituição (Famílias e Escolas, lote 16; contrato
 * `docs/familias-e-escolas/contratos/lote-16-cortesia.md`, seções 10.2 e 13.7): a contagem abaixo
 * de 20, a vaga livre e o formulário com o motivo, a indicada com cancelar, a ativa com parar (com a
 * janela), a encerrada e o "Contar de novo agora". O BFF é falso (o `fetch`).
 */

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const C1 = '11111111-1111-4111-8111-111111111111'
const C2 = '22222222-2222-4222-8222-222222222222'
const C3 = '33333333-3333-4333-8333-333333333333'
const BASE = `/api/admin/institutions/${ID}`

const detail = (over: Partial<InstitutionDetailView> = {}): InstitutionDetailView => ({
  id: ID,
  kind: 'clinica',
  name: 'Clínica Girassol',
  slug: 'clinica-girassol',
  contractModes: ['codigo'],
  status: 'em_uso',
  document: null,
  createdAt: '2026-11-28T12:00:00.000Z',
  updatedAt: '2026-11-28T12:00:00.000Z',
  codes: [
    {
      id: 'c2',
      code: 'GIRASSOL-NOVO',
      status: 'active',
      createdAt: '2026-11-29T12:00:00.000Z',
    },
    {
      id: 'c1',
      code: 'GIRASSOL-CRIAR',
      status: 'active',
      createdAt: '2026-11-28T12:00:00.000Z',
    },
  ],
  pendingInvitations: 0,
  staffEntries: [],
  ...over,
})

const item = (over: Record<string, unknown> = {}) => ({
  id: C1,
  status: 'indicada',
  childName: 'Theo Lima',
  email: 'familia@exemplo.com.br',
  indicatedVia: 'equipe',
  indicatedAt: '2026-12-03T13:00:00.000Z',
  acceptedAt: null,
  lastDay: null,
  renews: false,
  renewalStopped: false,
  endedAt: null,
  endedReason: null,
  rank: null,
  indicatedByName: 'Marina',
  grants: [],
  ...over,
})

const ACTIVE = item({
  id: C2,
  status: 'ativa',
  childName: 'Ana S.',
  email: 'ana@exemplo.com.br',
  indicatedVia: 'instituicao',
  indicatedByName: 'Paula Souza',
  acceptedAt: '2026-12-03T15:00:00.000Z',
  lastDay: '2026-12-31',
  renews: true,
  rank: 1,
  grants: [
    { month: '2026-12', status: 'liberada', grantedAt: '2026-12-03T15:00:00.000Z', attempts: 1 },
    { month: '2027-01', status: 'pendente', grantedAt: null, attempts: 3 },
  ],
})

const ENDED = item({
  id: C3,
  status: 'encerrada',
  childName: 'Bia',
  endedAt: '2026-11-02T12:00:00.000Z',
  endedReason: 'parada',
})

const view = (over: Record<string, unknown> = {}) => ({
  institution: { id: ID, name: 'Clínica Girassol', kind: 'clinica' },
  payingFamilies: 7,
  countedOn: '2026-12-03',
  slots: 0,
  open: 0,
  canIndicate: false,
  indicateBlocked: 'sem-vaga',
  courtesies: [],
  ...over,
})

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

const text = () => (document.body.textContent ?? '').replace(/ /g, ' ')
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
      el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
const submit = async (form: Element | null) => {
  if (!form) throw new Error('formulário não encontrado')
  await act(async () => {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })
  await flush()
  await flush()
}

function block(role = 'admin', inst = detail()) {
  return mount(
    <InstitutionCourtesy institution={inst} canWrite={role === 'admin'} onChanged={() => {}} />,
  )
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('lote 16: o bloco "Plano de cortesia" no Admin', () => {
  test('abaixo de 20: a contagem do dia com o rodapé, e nada para indicar', async () => {
    mockFetch((call) => (call.url === `${BASE}/courtesy` ? Response.json(view()) : undefined))
    const { root } = await block()
    try {
      expect(text()).toContain('Plano de cortesia')
      expect(text()).toContain(
        '7 famílias pagantes. Faltam 13 para o primeiro plano de cortesia. Contagem de 3 de dezembro.',
      )
      expect(text()).toContain(
        'A instituição vê só quantas famílias pagam pelo código, nunca quem paga.',
      )
      expect(buttons('Contar de novo agora')).toHaveLength(1)
      expect(buttons('Indicar o bolsista')).toHaveLength(0)
      expect(text().includes('Bolsista ainda não indicado.')).toBe(false)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('vaga livre: "Bolsista ainda não indicado.", o formulário com o motivo e o e-mail que não saiu', async () => {
    let reads = 0
    mockFetch((call) => {
      if (call.url === `${BASE}/courtesy`) {
        reads++
        return Response.json(
          reads === 1
            ? view({ payingFamilies: 22, slots: 1, canIndicate: true, indicateBlocked: null })
            : view({
                payingFamilies: 22,
                slots: 1,
                open: 1,
                indicateBlocked: 'sem-vaga',
                courtesies: [item()],
              }),
        )
      }
      if (call.url === `${BASE}/courtesies` && call.method === 'POST')
        return Response.json({ courtesy: item(), emailSent: false }, { status: 201 })
      return undefined
    })
    let changed = 0
    const { root } = await mount(
      <InstitutionCourtesy
        institution={detail()}
        canWrite
        onChanged={() => {
          changed++
        }}
      />,
    )
    try {
      expect(text()).toContain(
        '22 famílias pagantes pelo código. A Clínica Girassol tem 1 plano de cortesia. Faltam 18 para o próximo.',
      )
      expect(text()).toContain('Bolsista ainda não indicado.')
      await click(buttons('Indicar o bolsista')[0])
      const form = document.querySelector('form[aria-label="Indicar o bolsista"]')
      expect(form === null).toBe(false)
      expect(text()).toContain('Fica registrado. De 10 a 500 caracteres.')
      expect(text()).toContain(
        'A família recebe um e-mail com o link do código da Clínica Girassol. Ela entra com este e-mail e faz a inscrição sem pagar. A indicação vale por 30 dias.',
      )

      // Sem e-mail, sem nome e com o motivo curto: os erros nos campos e nada é enviado.
      await setValue(document.querySelector('#inst-cortesia-motivo'), 'curto')
      await submit(form)
      expect(text()).toContain('Confira o e-mail do responsável.')
      expect(text()).toContain('Escreva como a criança é chamada, com 3 a 60 caracteres.')
      expect(text()).toContain('Escreva o motivo, de 10 a 500 caracteres.')
      expect(calls.some((c) => c.method === 'POST')).toBe(false)

      await setValue(document.querySelector('#inst-cortesia-email'), ' Familia@Exemplo.com.br ')
      await setValue(document.querySelector('#inst-cortesia-crianca'), '  Theo   Lima ')
      await setValue(
        document.querySelector('#inst-cortesia-motivo'),
        ' A coordenação pediu   pelo telefone. ',
      )
      await submit(document.querySelector('form[aria-label="Indicar o bolsista"]'))
      expect(calls.find((c) => c.method === 'POST')).toEqual({
        url: `${BASE}/courtesies`,
        method: 'POST',
        body: {
          email: 'familia@exemplo.com.br',
          childName: 'Theo Lima',
          reason: 'A coordenação pediu pelo telefone.',
        },
      })
      // O e-mail não saiu: o código do link é o ativo mais antigo.
      expect(text()).toContain(
        'Indicação feita, mas o e-mail não saiu. Avise a família para entrar pelo código GIRASSOL-CRIAR com o e-mail familia@exemplo.com.br.',
      )
      // A lista é lida de novo e a página relê as entradas da equipe.
      expect(reads).toBe(2)
      expect(changed).toBe(1)
      expect(text()).toContain(
        'Theo Lima · esperando a família (familia@exemplo.com.br), indicada em 3 de dezembro.',
      )
      expect(document.querySelector('form[aria-label="Indicar o bolsista"]') === null).toBe(true)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('indicar sem vaga: a frase do servidor e a lista lida de novo', async () => {
    let reads = 0
    mockFetch((call) => {
      if (call.url === `${BASE}/courtesy`) {
        reads++
        return Response.json(
          view({ payingFamilies: 20, slots: 1, canIndicate: true, indicateBlocked: null }),
        )
      }
      if (call.url === `${BASE}/courtesies`)
        return Response.json(
          {
            error: {
              code: 'COURTESY_EXISTS',
              message: 'Já existe uma indicação aberta para este e-mail.',
            },
          },
          { status: 409 },
        )
      return undefined
    })
    const { root } = await block()
    try {
      await click(buttons('Indicar o bolsista')[0])
      await setValue(document.querySelector('#inst-cortesia-email'), 'familia@exemplo.com.br')
      await setValue(document.querySelector('#inst-cortesia-crianca'), 'Theo Lima')
      await setValue(document.querySelector('#inst-cortesia-motivo'), 'A clínica pediu por e-mail.')
      await submit(document.querySelector('form[aria-label="Indicar o bolsista"]'))
      expect(document.querySelector('[role="alert"]')?.textContent).toBe(
        'Já existe uma indicação aberta para este e-mail.',
      )
      expect(reads).toBe(1)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a indicada com cancelar, a ativa com parar (janela de confirmação) e a encerrada', async () => {
    mockFetch((call) => {
      if (call.url === `${BASE}/courtesy`)
        return Response.json(
          view({
            payingFamilies: 41,
            slots: 2,
            open: 2,
            indicateBlocked: 'sem-vaga',
            courtesies: [item(), ACTIVE, ENDED],
          }),
        )
      if (call.url.endsWith('/cancel'))
        return Response.json({ courtesy: { ...item(), status: 'cancelada' } })
      if (call.url.endsWith('/stop'))
        return Response.json({ courtesy: { ...ACTIVE, renews: false, renewalStopped: true } })
      return undefined
    })
    const { root } = await block()
    try {
      const rows = [...document.querySelectorAll('ul[aria-label="Cortesias"] > li')]
      expect(rows).toHaveLength(3)
      const [indicated, active, ended] = rows
      expect(indicated?.textContent).toContain(
        'Theo Lima · esperando a família (familia@exemplo.com.br), indicada em 3 de dezembro.',
      )
      expect(indicated?.textContent).toContain('Indicada pela equipe (Marina).')
      expect(active?.textContent).toContain(
        'Ana S. · em uso desde 3 de dezembro, vale até 31 de dezembro. Renova no fim do mês enquanto houver 20 famílias pagantes.',
      )
      // Só no Admin: quem indicou, os meses liberados e a última falha.
      expect(active?.textContent).toContain('Indicada pela instituição (Paula Souza).')
      expect(active?.textContent).toContain('Mês liberado: dezembro de 2026.')
      expect(active?.textContent).toContain('O members não respondeu na última tentativa.')
      expect(ended?.textContent).toContain(
        'Bia · encerrado em 2 de novembro: a renovação foi parada.',
      )
      expect(buttons('Cancelar a indicação', ended)).toHaveLength(0)
      expect(buttons('Parar a renovação', ended)).toHaveLength(0)
      expect(buttons('Parar a renovação', indicated)).toHaveLength(0)

      await click(buttons('Cancelar a indicação', indicated)[0])
      expect(calls.filter((c) => c.method === 'POST').map((c) => [c.url, c.body])).toEqual([
        [`${BASE}/courtesies/${C1}/cancel`, {}],
      ])

      await click(buttons('Parar a renovação', active)[0])
      const dialog = document.querySelector('[role="dialog"]')
      expect(dialog?.textContent).toContain('Parar a renovação do plano de cortesia de Ana S.?')
      expect(dialog?.textContent).toContain(
        'O plano vale até 31 de dezembro e não é renovado. Depois disso, a vaga volta e dá para indicar outra família.',
      )
      expect(calls.some((c) => c.url.endsWith('/stop'))).toBe(false)
      expect(buttons('Voltar', dialog ?? document)).toHaveLength(1)
      await click(buttons('Parar a renovação', dialog ?? document)[0])
      expect(calls.filter((c) => c.url.endsWith('/stop')).map((c) => c.url)).toEqual([
        `${BASE}/courtesies/${C2}/stop`,
      ])
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a renovação já parada não oferece parar de novo', async () => {
    mockFetch((call) =>
      call.url === `${BASE}/courtesy`
        ? Response.json(
            view({
              payingFamilies: 20,
              slots: 1,
              open: 1,
              courtesies: [{ ...ACTIVE, renews: false, renewalStopped: true }],
            }),
          )
        : undefined,
    )
    const { root } = await block()
    try {
      expect(text()).toContain('Não será renovado: termina em 31 de dezembro.')
      expect(buttons('Parar a renovação')).toHaveLength(0)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('"Contar de novo agora" troca a contagem; contagem rodando mostra a frase', async () => {
    let busy = false
    mockFetch((call) => {
      if (call.url === `${BASE}/courtesy`) return Response.json(view({ countedOn: null }))
      if (call.url === `${BASE}/courtesy/recount`)
        return busy
          ? Response.json(
              {
                error: {
                  code: 'COURTESY_COUNT_BUSY',
                  message: 'A contagem está rodando agora. Tente de novo em instantes.',
                },
              },
              { status: 409 },
            )
          : Response.json(view({ payingFamilies: 19, countedOn: '2026-12-04' }))
      return undefined
    })
    const { root } = await block()
    try {
      expect(text()).toContain('A primeira contagem sai amanhã de manhã.')
      await click(buttons('Contar de novo agora')[0])
      expect(calls.at(-1)).toEqual({
        url: `${BASE}/courtesy/recount`,
        method: 'POST',
        body: {},
      })
      expect(text()).toContain(
        '19 famílias pagantes. Falta 1 para o primeiro plano de cortesia. Contagem de 4 de dezembro.',
      )
      busy = true
      await click(buttons('Contar de novo agora')[0])
      // A contagem de antes continua na tela.
      expect(text()).toContain('Contagem de 4 de dezembro.')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a equipe sem Admin lê, sem contar de novo, indicar, cancelar nem parar', async () => {
    mockFetch((call) =>
      call.url === `${BASE}/courtesy`
        ? Response.json(
            view({
              payingFamilies: 41,
              slots: 2,
              open: 2,
              canIndicate: false,
              courtesies: [item(), ACTIVE],
            }),
          )
        : undefined,
    )
    const { root } = await block('staff')
    try {
      expect(text()).toContain('Theo Lima · esperando a família')
      for (const label of [
        'Contar de novo agora',
        'Indicar o bolsista',
        'Cancelar a indicação',
        'Parar a renovação',
      ])
        expect(buttons(label)).toHaveLength(0)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('sem código ativo: a frase do bloqueio, sem o botão de indicar', async () => {
    mockFetch((call) =>
      call.url === `${BASE}/courtesy`
        ? Response.json(
            view({
              payingFamilies: 25,
              slots: 1,
              canIndicate: false,
              indicateBlocked: 'sem-codigo',
            }),
          )
        : undefined,
    )
    const { root } = await block()
    try {
      expect(text()).toContain('Bolsista ainda não indicado.')
      expect(text()).toContain('A Clínica Girassol ainda não tem um código ativo para as famílias.')
      expect(buttons('Indicar o bolsista')).toHaveLength(0)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('na página da instituição: o bloco só aparece com o modo código', async () => {
    const page = (modes: InstitutionDetailView['contractModes']) =>
      mockFetch((call) => {
        if (call.url === BASE)
          return Response.json({ institution: detail({ contractModes: modes }) })
        if (call.url === `${BASE}/people`) return Response.json({ people: [] })
        if (call.url === `${BASE}/courtesy`) return Response.json(view())
        return undefined
      })
    page(['codigo'])
    let mounted = await mount(<InstitutionDetailClient institutionId={ID} currentRole="admin" />)
    try {
      expect(document.querySelector('#inst-cortesia')?.textContent).toBe('Plano de cortesia')
      expect(calls.some((c) => c.url === `${BASE}/courtesy`)).toBe(true)
    } finally {
      await act(async () => mounted.root.unmount())
    }
    document.body.innerHTML = ''
    page(['grade'])
    mounted = await mount(<InstitutionDetailClient institutionId={ID} currentRole="admin" />)
    try {
      expect(document.querySelector('#inst-cortesia') === null).toBe(true)
      expect(calls.some((c) => c.url === `${BASE}/courtesy`)).toBe(false)
    } finally {
      await act(async () => mounted.root.unmount())
    }
  })
})
