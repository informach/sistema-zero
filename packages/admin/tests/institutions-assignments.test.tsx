import { afterEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type {
  InstitutionAssignmentsAdminView,
  InstitutionDetailView,
} from '@sistemazero/core/institutions'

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
const { InstitutionAssignments } = await import(
  '../src/app/admin/instituicoes/[id]/institution-assignments'
)
const { InstitutionDetailClient } = await import(
  '../src/app/admin/instituicoes/[id]/institution-detail-client'
)

/**
 * O bloco "Tarefas e planos" na página da instituição (Famílias e Escolas, lote 18; contrato
 * `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 10, 12.2 e 15.6): o vazio, as
 * linhas da tarefa e do plano, a contagem por fase e o rodapé, sem nenhum nome de criança, sem o
 * objetivo do plano e sem fatos (regra adotada 86). O BFF é falso (o `fetch`).
 */

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const BASE = `/api/admin/institutions/${ID}`

const EMPTY_COUNTS: InstitutionAssignmentsAdminView['counts'] = {
  rascunho: 0,
  agendada: 0,
  em_andamento: 0,
  prazo_encerrado: 0,
  encerrada: 0,
}

const view = (
  over: Partial<InstitutionAssignmentsAdminView> = {},
): InstitutionAssignmentsAdminView => ({
  counts: { ...EMPTY_COUNTS, em_andamento: 2 },
  items: [
    {
      id: 'a1',
      kind: 'tarefa',
      lessonSetTitle: 'Nave Contra Asteroides, aulas 1 a 3',
      recipients: 28,
      phase: 'em_andamento',
      // 3 de setembro 00:00 de São Paulo; entrega até 14 de setembro (o prazo guardado é o dia 15).
      startsAt: '2026-09-03T03:00:00.000Z',
      dueAt: '2026-09-15T03:00:00.000Z',
      resultsRecordedAt: null,
      createdByRole: 'professor',
    },
    {
      id: 'a2',
      kind: 'plano',
      lessonSetTitle: 'A Chave do Farol, aulas 1 a 3',
      recipients: 1,
      phase: 'em_andamento',
      startsAt: '2026-09-01T15:00:00.000Z',
      dueAt: null,
      resultsRecordedAt: null,
      createdByRole: 'profissional',
    },
  ],
  ...over,
})

const detail = (over: Partial<InstitutionDetailView> = {}): InstitutionDetailView => ({
  id: ID,
  kind: 'escola',
  name: 'Colégio Araucária',
  slug: 'colegio-araucaria',
  contractModes: ['grade'],
  status: 'em_uso',
  document: null,
  createdAt: '2026-11-28T12:00:00.000Z',
  updatedAt: '2026-11-28T12:00:00.000Z',
  codes: [],
  pendingInvitations: 0,
  staffEntries: [],
  ...over,
})

type Call = { url: string; method: string }
const originalFetch = globalThis.fetch
let calls: Call[] = []

function mockFetch(handle: (call: Call) => Response | undefined) {
  calls = []
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const call = { url: String(url), method: init?.method ?? 'GET' }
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
const byTestId = (id: string) => document.querySelector(`[data-testid="${id}"]`)
const buttons = (label: string) =>
  [...document.querySelectorAll('button')].filter((b) => b.textContent?.trim() === label)

const FOOTNOTE =
  'A equipe vê só a lista. O andamento de cada criança fica com quem passou a tarefa e com a família.'

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('lote 18: o bloco "Tarefas e planos" no Admin', () => {
  test('o vazio: a frase do core e o rodapé', async () => {
    mockFetch((call) =>
      call.url === `${BASE}/assignments`
        ? Response.json({ counts: EMPTY_COUNTS, items: [] })
        : undefined,
    )
    const { root } = await mount(<InstitutionAssignments institutionId={ID} />)
    try {
      expect(document.querySelector('#inst-tarefas')?.textContent).toBe('Tarefas e planos')
      expect(byTestId('tarefas-vazio')?.textContent).toBe(
        'Nenhuma tarefa ou plano combinado ainda.',
      )
      expect(byTestId('tarefas-lista') === null).toBe(true)
      expect(byTestId('tarefas-rodape')?.textContent).toBe(FOOTNOTE)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('as linhas da tarefa e do plano, a contagem por fase e o rodapé, sem nome de criança', async () => {
    // O serviço de verdade não manda nomes, objetivo nem fatos; a tela também não os escreveria.
    const leaky = {
      ...view(),
      recipientNames: ['Theo Lima'],
      items: view().items.map((item) => ({
        ...item,
        childName: 'Theo Lima',
        objective: 'Ganhar confiança para ler as instruções',
        facts: { lessonsDone: 2 },
      })),
    }
    mockFetch((call) => (call.url === `${BASE}/assignments` ? Response.json(leaky) : undefined))
    const { root } = await mount(<InstitutionAssignments institutionId={ID} />)
    try {
      const rows = [...document.querySelectorAll('[data-testid="tarefas-lista"] li')].map(
        (li) => li.textContent,
      )
      expect(rows).toEqual([
        'Tarefa · Nave Contra Asteroides, aulas 1 a 3 · 28 crianças · de 3 a 14 de setembro · Em andamento',
        'Plano combinado · A Chave do Farol, aulas 1 a 3 · 1 criança · Em andamento',
      ])
      expect(byTestId('tarefas-fases')?.textContent).toBe('Em andamento: 2')
      expect(byTestId('tarefas-rodape')?.textContent).toBe(FOOTNOTE)
      expect(byTestId('tarefas-recorte') === null).toBe(true)
      expect(text().includes('Theo')).toBe(false)
      expect(text().includes('Ganhar confiança')).toBe(false)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('mais tarefas do que a lista traz: a contagem de cada fase e o recorte', async () => {
    const first = view().items[0]
    if (!first) throw new Error('fixture sem item')
    mockFetch((call) =>
      call.url === `${BASE}/assignments`
        ? Response.json(
            view({
              counts: { ...EMPTY_COUNTS, rascunho: 1, em_andamento: 50, encerrada: 12 },
              items: Array.from({ length: 50 }, (_, i) => ({ ...first, id: `t${i}` })),
            }),
          )
        : undefined,
    )
    const { root } = await mount(<InstitutionAssignments institutionId={ID} />)
    try {
      expect(byTestId('tarefas-fases')?.textContent).toBe(
        'Rascunho: 1Em andamento: 50Encerrada: 12',
      )
      expect(document.querySelectorAll('[data-testid="tarefas-lista"] li')).toHaveLength(50)
      expect(byTestId('tarefas-recorte')?.textContent).toBe(
        'Mostrando 50 de 63, do mais novo para o mais antigo.',
      )
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('leitura que falha: "Não conseguimos carregar as tarefas e os planos", com nova tentativa', async () => {
    let reads = 0
    mockFetch((call) => {
      if (call.url !== `${BASE}/assignments`) return undefined
      reads++
      return reads === 1
        ? Response.json({ error: { code: 'X', message: 'x' } }, { status: 502 })
        : Response.json(view())
    })
    const { root } = await mount(<InstitutionAssignments institutionId={ID} />)
    try {
      expect(text()).toContain('Não conseguimos carregar as tarefas e os planos')
      await act(async () => buttons('Tentar de novo')[0]?.click())
      await flush()
      await flush()
      expect(document.querySelectorAll('[data-testid="tarefas-lista"] li')).toHaveLength(2)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('na página da instituição: o bloco vem depois do mural e só lê', async () => {
    mockFetch((call) => {
      if (call.url === BASE) return Response.json({ institution: detail() })
      if (call.url === `${BASE}/people`) return Response.json({ people: [] })
      if (call.url === `${BASE}/mural`)
        return Response.json({
          kind: 'escola',
          toggleable: false,
          on: true,
          consents: null,
          syncedAt: null,
          pendingSync: false,
        })
      if (call.url === `${BASE}/assignments`) return Response.json(view())
      return undefined
    })
    const { root } = await mount(<InstitutionDetailClient institutionId={ID} currentRole="admin" />)
    try {
      const headings = [...document.querySelectorAll('h2')].map((h) => h.id).filter(Boolean)
      const mural = headings.indexOf('inst-mural')
      const tasks = headings.indexOf('inst-tarefas')
      expect(mural >= 0 && tasks === mural + 1).toBe(true)
      expect(document.querySelectorAll('[data-testid="tarefas-lista"] li')).toHaveLength(2)
      expect(
        document.querySelectorAll('section[aria-labelledby="inst-tarefas"] button'),
      ).toHaveLength(0)
      expect(calls.filter((c) => c.url === `${BASE}/assignments`).map((c) => c.method)).toEqual([
        'GET',
      ])
    } finally {
      await act(async () => root.unmount())
    }
  })
})
