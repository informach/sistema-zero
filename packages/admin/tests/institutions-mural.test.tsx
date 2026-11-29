import { afterEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { InstitutionDetailView, InstitutionMuralView } from '@sistemazero/core/institutions'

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
const { InstitutionMural } = await import('../src/app/admin/instituicoes/[id]/institution-mural')
const { InstitutionDetailClient } = await import(
  '../src/app/admin/instituicoes/[id]/institution-detail-client'
)

/**
 * O bloco "Mural" na página da instituição (Famílias e Escolas, lote 17; contrato
 * `docs/familias-e-escolas/contratos/lote-17-mural.md`, seções 12.4 e 13.5): a clínica desligada
 * com o botão de ligar e o motivo, a ligada com quantas famílias autorizaram, a escola e o projeto
 * com a frase sem botão, o "sendo preparado", a equipe sem Admin só lendo e a recusa do servidor.
 * O BFF é falso (o `fetch`).
 */

const ID = '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f'
const BASE = `/api/admin/institutions/${ID}`

const detail = (over: Partial<InstitutionDetailView> = {}): InstitutionDetailView => ({
  id: ID,
  kind: 'clinica',
  name: 'Clínica Girassol',
  slug: 'clinica-girassol',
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

const mural = (over: Partial<InstitutionMuralView> = {}): InstitutionMuralView => ({
  kind: 'clinica',
  toggleable: true,
  on: false,
  consents: 0,
  syncedAt: '2026-11-29T12:00:00.000Z',
  pendingSync: false,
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
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set?.call(el, value)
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

function block(canWrite = true, name = 'Clínica Girassol', onChanged: () => void = () => {}) {
  return mount(
    <InstitutionMural institution={{ id: ID, name }} canWrite={canWrite} onChanged={onChanged} />,
  )
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('lote 17: o bloco "Mural" no Admin', () => {
  test('clínica desligada: o aviso, "Ligar o mural da Clínica Girassol" e o motivo de 10 a 500', async () => {
    let reads = 0
    mockFetch((call) => {
      if (call.url === `${BASE}/mural` && call.method === 'GET') {
        reads++
        return Response.json(mural())
      }
      if (call.url === `${BASE}/mural` && call.method === 'POST')
        return Response.json(mural({ on: true, consents: 4, pendingSync: true }))
      return undefined
    })
    let changed = 0
    const { root } = await block(true, 'Clínica Girassol', () => {
      changed++
    })
    try {
      expect(document.querySelector('#inst-mural')?.textContent).toBe('Mural')
      expect(document.querySelector('[data-testid="mural-estado"]')?.textContent).toBe(
        'Desligado. Se ligar, cada família decide, na área dos pais, se a criança participa. Quem não autorizar não aparece.',
      )
      expect(text().includes('O mural ainda está sendo preparado.')).toBe(false)
      await click(buttons('Ligar o mural da Clínica Girassol')[0])
      const form = document.querySelector('form[aria-label="Ligar o mural da Clínica Girassol"]')
      expect(form === null).toBe(false)
      expect(text()).toContain('Fica registrado. De 10 a 500 caracteres.')

      // Motivo curto: o erro no campo e nada é enviado.
      await setValue(document.querySelector('#inst-mural-motivo'), 'curto')
      await submit(form)
      expect(text()).toContain('Escreva o motivo, de 10 a 500 caracteres.')
      expect(calls.some((c) => c.method === 'POST')).toBe(false)

      await setValue(
        document.querySelector('#inst-mural-motivo'),
        '  A coordenação   pediu por e-mail. ',
      )
      await submit(document.querySelector('form[aria-label="Ligar o mural da Clínica Girassol"]'))
      expect(calls.find((c) => c.method === 'POST')).toEqual({
        url: `${BASE}/mural`,
        method: 'POST',
        body: { on: true, reason: 'A coordenação pediu por e-mail.' },
      })
      // A vista nova vem da resposta: ligada, as famílias e o "sendo preparado".
      expect(document.querySelector('[data-testid="mural-estado"]')?.textContent).toBe(
        'Ligado. 4 famílias autorizaram.',
      )
      expect(document.querySelector('[data-testid="mural-preparando"]')?.textContent).toBe(
        'O mural ainda está sendo preparado.',
      )
      expect(buttons('Desligar o mural')).toHaveLength(1)
      expect(document.querySelector('form[aria-label]') === null).toBe(true)
      // Ligar grava uma entrada da equipe: a página relê as entradas.
      expect(changed).toBe(1)
      expect(reads).toBe(1)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('clínica ligada: quantas famílias autorizaram e "Desligar o mural" manda on=false', async () => {
    mockFetch((call) => {
      if (call.url !== `${BASE}/mural`) return undefined
      return call.method === 'POST'
        ? Response.json(mural({ on: false, consents: 1 }))
        : Response.json(mural({ on: true, consents: 1 }))
    })
    const { root } = await block()
    try {
      expect(document.querySelector('[data-testid="mural-estado"]')?.textContent).toBe(
        'Ligado. 1 família autorizou.',
      )
      await click(buttons('Desligar o mural')[0])
      await setValue(
        document.querySelector('#inst-mural-motivo'),
        'A clínica pediu para pausar o mural.',
      )
      await submit(document.querySelector('form[aria-label="Desligar o mural"]'))
      expect(calls.find((c) => c.method === 'POST')?.body).toEqual({
        on: false,
        reason: 'A clínica pediu para pausar o mural.',
      })
      expect(buttons('Ligar o mural da Clínica Girassol')).toHaveLength(1)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('escola e projeto: a frase do mural ligado, sem botão nem motivo', async () => {
    for (const [kind, name, phrase] of [
      [
        'escola',
        'Colégio Araucária',
        'O mural da escola está ligado para as crianças com vínculo, separado por segmento.',
      ],
      [
        'parceira',
        'Projeto Semear',
        'O mural do projeto está ligado para as crianças com vínculo.',
      ],
    ] as const) {
      mockFetch((call) =>
        call.url === `${BASE}/mural`
          ? Response.json(mural({ kind, toggleable: false, on: true, consents: null }))
          : undefined,
      )
      const { root } = await block(true, name)
      try {
        expect(document.querySelector('[data-testid="mural-estado"]')?.textContent).toBe(phrase)
        expect(
          document.querySelectorAll('section[aria-labelledby="inst-mural"] button').length,
        ).toBe(0)
        expect(document.querySelector('#inst-mural-motivo') === null).toBe(true)
      } finally {
        await act(async () => root.unmount())
      }
      document.body.innerHTML = ''
    }
  })

  test('enquanto a sincronização está pendente: "O mural ainda está sendo preparado."', async () => {
    mockFetch((call) =>
      call.url === `${BASE}/mural`
        ? Response.json(
            mural({
              kind: 'escola',
              toggleable: false,
              on: true,
              consents: null,
              pendingSync: true,
            }),
          )
        : undefined,
    )
    const { root } = await block(true, 'Colégio Araucária')
    try {
      expect(document.querySelector('[data-testid="mural-preparando"]')?.textContent).toBe(
        'O mural ainda está sendo preparado.',
      )
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a equipe sem Admin lê o estado da clínica, sem o botão', async () => {
    mockFetch((call) =>
      call.url === `${BASE}/mural` ? Response.json(mural({ on: true, consents: 2 })) : undefined,
    )
    const { root } = await block(false)
    try {
      expect(document.querySelector('[data-testid="mural-estado"]')?.textContent).toBe(
        'Ligado. 2 famílias autorizaram.',
      )
      expect(buttons('Desligar o mural')).toHaveLength(0)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a recusa do servidor (MURAL_NOT_CLINIC) mostra a frase e lê de novo', async () => {
    let reads = 0
    mockFetch((call) => {
      if (call.url !== `${BASE}/mural`) return undefined
      if (call.method === 'POST')
        return Response.json(
          { error: { code: 'MURAL_NOT_CLINIC', message: 'Só o mural da clínica liga e desliga.' } },
          { status: 409 },
        )
      reads++
      return Response.json(
        reads === 1
          ? mural()
          : mural({ kind: 'escola', toggleable: false, on: true, consents: null }),
      )
    })
    const { root } = await block()
    try {
      await click(buttons('Ligar o mural da Clínica Girassol')[0])
      await setValue(document.querySelector('#inst-mural-motivo'), 'A coordenação pediu hoje.')
      await submit(document.querySelector('form[aria-label="Ligar o mural da Clínica Girassol"]'))
      expect(document.querySelector('[role="alert"]')?.textContent).toBe(
        'Só o mural da clínica liga e desliga.',
      )
      expect(reads).toBe(2)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('leitura que falha: "Não conseguimos carregar o mural", com nova tentativa', async () => {
    let reads = 0
    mockFetch((call) => {
      if (call.url !== `${BASE}/mural`) return undefined
      reads++
      return reads === 1
        ? Response.json({ error: { code: 'X', message: 'x' } }, { status: 503 })
        : Response.json(mural())
    })
    const { root } = await block()
    try {
      expect(text()).toContain('Não conseguimos carregar o mural')
      await click(buttons('Tentar de novo')[0])
      expect(buttons('Ligar o mural da Clínica Girassol')).toHaveLength(1)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('na página da instituição: o bloco aparece e lê o mural', async () => {
    mockFetch((call) => {
      if (call.url === BASE) return Response.json({ institution: detail() })
      if (call.url === `${BASE}/people`) return Response.json({ people: [] })
      if (call.url === `${BASE}/mural`) return Response.json(mural({ on: true, consents: 3 }))
      return undefined
    })
    const { root } = await mount(<InstitutionDetailClient institutionId={ID} currentRole="admin" />)
    try {
      expect(document.querySelector('#inst-mural')?.textContent).toBe('Mural')
      expect(calls.some((c) => c.url === `${BASE}/mural` && c.method === 'GET')).toBe(true)
      expect(document.querySelector('[data-testid="mural-estado"]')?.textContent).toBe(
        'Ligado. 3 famílias autorizaram.',
      )
    } finally {
      await act(async () => root.unmount())
    }
  })
})
