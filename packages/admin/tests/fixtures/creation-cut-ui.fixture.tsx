import { afterEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  CREATION_CUT_FLOW,
  creationCutDrainText,
  creationCutErrorMessage,
  creationCutProgressText,
  creationCutSourceText,
  creationCutSummaryLabel,
} from '../../src/lib/creation-cut'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

const nextNavigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...nextNavigation,
  usePathname: () => '/admin/virada-das-criacoes',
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
const { CreationCutClient } = await import(
  '../../src/app/admin/virada-das-criacoes/creation-cut-client'
)

const originalFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = originalFetch
})

const status = {
  environment: 'staging',
  database: 'railway',
  takenAt: '2026-12-08T12:00:00.000000Z',
  sourceMode: 'legacy',
  subjects: { total: 7, importable: 4, skipped: { not_anchored: 3 } },
  precopies: { planned: 2, measured: 8 },
  cut: null,
}
const inventory = {
  takenAt: '2026-12-08T12:00:00.000000Z',
  blocked: false,
  blockers: [],
  notices: [{ code: 'in_flight', label: 'Reservas em voo', count: 1 }],
}
const freezePreview = {
  step: 'freeze',
  operation: '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f',
  token: 's'.repeat(40),
  expiresAt: '2026-12-08T18:00:00.000Z',
  takenAt: '2026-12-08T12:00:00.000000Z',
  sourceMode: 'legacy',
  summary: { subjects: 7, importable: 4, skipped: { not_anchored: 3 }, frozen: 0 },
  drainReadyAt: null,
  requires: { confirmation: 'CONGELAR', acceptSkips: null, force: null, recentLogin: true },
}

type Call = { url: string; method: string; body: unknown }
function server(apply: (call: Call) => Response, current: typeof status = status) {
  const calls: Call[] = []
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const call = {
      url: String(input),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    }
    calls.push(call)
    if (call.url.endsWith('/api/creation-cut/status')) return Response.json(current)
    if (call.url.endsWith('/api/creation-cut/inventory')) return Response.json(inventory)
    if (call.url.endsWith('/steps/freeze/preview')) return Response.json(freezePreview)
    return apply(call)
  }) as typeof fetch
  return calls
}

async function open() {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<CreationCutClient />))
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  return {
    container,
    close: async () => {
      await act(async () => root.unmount())
      container.remove()
    },
  }
}
function card(container: HTMLElement, name: string) {
  const found = container.querySelector(`[data-step="${name}"]`)
  if (!found) throw new Error(`Cartão ${name} ausente`)
  return found as HTMLElement
}
function button(scope: HTMLElement, label: string) {
  const found = [...scope.querySelectorAll('button')].find((b) => b.textContent === label)
  if (!found) throw new Error(`Botão ${label} ausente`)
  return found as HTMLButtonElement
}
async function type(input: HTMLInputElement, value: string) {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    setter?.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
async function click(target: HTMLElement) {
  await act(async () => {
    target.click()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

describe('a página "Virada das criações"', () => {
  test('o estado e o inventário em texto; o trabalhador dos bytes com o andamento', async () => {
    server(() => Response.json({}))
    const page = await open()
    const text = page.container.textContent ?? ''
    expect(page.container.querySelector('[data-source]')?.textContent).toBe(
      creationCutSourceText('legacy'),
    )
    expect(text).toContain('4 de 7 importáveis')
    expect(text).toContain('Nenhum corte aberto')
    expect(page.container.querySelector('[data-precopies]')?.textContent).toBe(
      '8 de 10 arquivos medidos. Faltam 2.',
    )
    expect(text).toContain('Nenhum bloqueio no inventário.')
    expect(text).toContain('Aviso: Reservas em voo (1)')
    expect(page.container.querySelectorAll('[data-bytes-worker]').length).toBe(2)
    expect(text).toContain('bun scripts/criacoes/copiar-bytes.ts --ambiente staging')
    await page.close()
  })

  test('a prévia, a palavra e o login recente: sem a palavra o botão fica parado; a recusa abre a confirmação', async () => {
    const calls = server(() =>
      Response.json(
        {
          error: {
            code: 'CREATION_CUT_RECENT_LOGIN_REQUIRED',
            message: 'Confirme a sua identidade.',
          },
        },
        { status: 403 },
      ),
    )
    const page = await open()
    const freeze = card(page.container, 'freeze')
    await click(button(freeze, 'Ver prévia'))
    expect(freeze.querySelector('[data-preview]') !== null).toBe(true)
    expect(freeze.textContent).toContain('Para aplicar, digite CONGELAR')
    expect(freeze.textContent).toContain('Pede login recente')
    expect(freeze.textContent).toContain(`${creationCutSummaryLabel('importable')}: 4`)
    const apply = button(freeze, 'Aplicar')
    expect(apply.disabled).toBe(true)
    const word = freeze.querySelector('input') as HTMLInputElement
    await type(word, 'CONGELA')
    expect(apply.disabled).toBe(true)
    await type(word, 'CONGELAR')
    expect(apply.disabled).toBe(false)
    await click(apply)
    const sent = calls.find((call) => call.url.endsWith('/steps/freeze/apply'))
    expect(sent?.body).toEqual({ token: freezePreview.token, confirmation: 'CONGELAR' })
    expect(freeze.querySelector('[data-error]')?.textContent).toBe(
      creationCutErrorMessage({ code: 'CREATION_CUT_RECENT_LOGIN_REQUIRED' }),
    )
    expect(page.container.querySelector('[data-step-up]') !== null).toBe(true)
    await page.close()
  })

  test('a senha errada na confirmação fica no painel, sem mandar ao login', async () => {
    const happyDOM = (window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM
    const originalUrl = window.location.href
    happyDOM.setURL('http://localhost/admin/virada-das-criacoes')
    const calls = server((call) =>
      call.url.endsWith('/api/session/step-up')
        ? Response.json(
            { error: { code: 'INVALID_CREDENTIALS', message: 'A senha não confere.' } },
            { status: 401 },
          )
        : Response.json(
            { error: { code: 'CREATION_CUT_RECENT_LOGIN_REQUIRED', message: 'Confirme.' } },
            { status: 403 },
          ),
    )
    const page = await open()
    try {
      const freeze = card(page.container, 'freeze')
      await click(button(freeze, 'Ver prévia'))
      await type(freeze.querySelector('input') as HTMLInputElement, 'CONGELAR')
      await click(button(freeze, 'Aplicar'))
      const panel = page.container.querySelector('[data-step-up]') as HTMLElement | null
      expect(panel !== null).toBe(true)
      if (!panel) return
      await type(
        panel.querySelector('#virada-step-up-password') as HTMLInputElement,
        'senha-errada',
      )
      await click(button(panel, 'Confirmar'))
      const sent = calls.filter((call) => call.url.endsWith('/api/session/step-up'))
      expect(sent.map((call) => call.body)).toEqual([{ password: 'senha-errada' }])
      // O recado da recusa no painel, e a página continua a mesma (sem /login).
      expect(panel.querySelector('[role="status"]')?.textContent).toBe(
        creationCutErrorMessage({ code: 'INVALID_CREDENTIALS' }),
      )
      expect(page.container.querySelector('[data-step-up]') !== null).toBe(true)
      expect(window.location.pathname).toBe('/admin/virada-das-criacoes')
    } finally {
      await page.close()
      happyDOM.setURL(originalUrl)
    }
  })
})

describe('depois da virada: ancorar quem tem histórico e nenhuma criação antiga', () => {
  const canonicalStatus = { ...status, sourceMode: 'canonical' }
  const qualifyPreview = {
    step: 'qualify',
    operation: '3d1c2f5e-7b8a-4c9d-8e0f-1a2b3c4d5e6f',
    token: 'q'.repeat(40),
    expiresAt: '2026-12-09T18:00:00.000Z',
    takenAt: '2026-12-09T12:00:00.000000Z',
    sourceMode: 'canonical',
    summary: {
      owners: { learnerProfile: 7, adultAccount: 1 },
      historyOnly: { learnerProfile: 15, adultAccount: 0 },
      alreadyAnchored: { learnerProfile: 6, adultAccount: 1 },
      planned: 15,
      batches: 1,
      skipped: { canonical_v1_history: 1 },
      needsReview: 0,
    },
    drainReadyAt: null,
    requires: { confirmation: 'ANCORAR', acceptSkips: null, force: null, recentLogin: false },
  }
  const qualifyInfo = CREATION_CUT_FLOW.find((info) => info.card === 'qualify')

  test('o cartão "Ancorar os sujeitos" explica a ancoragem depois da virada; a prévia, ANCORAR e a aplicação, sem login recente', async () => {
    const calls = server(
      (call) =>
        call.url.endsWith('/steps/qualify/preview')
          ? Response.json(qualifyPreview)
          : Response.json({
              step: 'qualify',
              operation: qualifyPreview.operation,
              sourceMode: 'canonical',
              summary: {
                planned: 15,
                handledBefore: 0,
                handledNow: 15,
                outcomes: { applied: 15 },
                partial: 0,
              },
              partial: false,
              token: null,
            }),
      canonicalStatus,
    )
    const page = await open()
    try {
      expect(qualifyInfo?.afterVirada).toBeDefined()
      expect(page.container.querySelector('[data-source]')?.textContent).toBe(
        creationCutSourceText('canonical'),
      )
      const qualify = card(page.container, 'qualify')
      expect(qualify.querySelector('[data-step-what]')?.textContent).toBe(
        qualifyInfo?.afterVirada?.what,
      )
      expect(qualify.textContent).toContain('nenhuma criação antiga')
      await click(button(qualify, 'Ver prévia'))
      expect(qualify.querySelector('[data-preview]') !== null).toBe(true)
      expect(qualify.textContent).toContain('Para aplicar, digite ANCORAR')
      // Ancorar não pede login recente, antes ou depois da virada.
      expect(qualify.textContent).not.toContain('Pede login recente')
      expect(qualify.textContent).toContain(
        `${creationCutSummaryLabel('historyOnly')}: learnerProfile 15, adultAccount 0`,
      )
      expect(qualify.textContent).toContain(
        `${creationCutSummaryLabel('skipped')}: canonical_v1_history 1`,
      )
      const apply = button(qualify, 'Aplicar')
      expect(apply.disabled).toBe(true)
      await type(qualify.querySelector('input') as HTMLInputElement, 'ANCORAR')
      expect(apply.disabled).toBe(false)
      await click(apply)
      const sent = calls.find((call) => call.url.endsWith('/steps/qualify/apply'))
      expect(sent?.method).toBe('POST')
      expect(sent?.body).toEqual({ token: qualifyPreview.token, confirmation: 'ANCORAR' })
      const result = qualify.querySelector('[data-result]') as HTMLElement | null
      expect(result !== null).toBe(true)
      expect(result?.textContent).toContain('Aplicado.')
      expect(result?.textContent).toContain(`${creationCutSummaryLabel('outcomes')}: applied 15`)
      expect(result?.textContent).toContain(qualifyInfo?.afterVirada?.next ?? '-')
      expect(page.container.querySelector('[data-step-up]') !== null).toBe(false)
    } finally {
      await page.close()
    }
  })

  test('no legado, o mesmo cartão mostra o texto de antes da virada', async () => {
    server(() => Response.json({}))
    const page = await open()
    try {
      const qualify = card(page.container, 'qualify')
      expect(qualify.querySelector('[data-step-what]')?.textContent).toBe(qualifyInfo?.what)
    } finally {
      await page.close()
    }
  })
})

describe('os textos da página', () => {
  test('o andamento, a folga da pausa e os erros em texto', () => {
    expect(creationCutProgressText({ planned: 0, measured: 0 })).toBe(
      'Nenhum arquivo planejado ainda.',
    )
    expect(creationCutProgressText({ planned: 0, measured: 5 })).toBe(
      'Todos os 5 arquivos estão medidos.',
    )
    const now = Date.parse('2026-12-08T12:00:00.000Z')
    expect(creationCutDrainText(null, now)).toBeNull()
    expect(creationCutDrainText('2026-12-08T11:59:00.000Z', now)).toBe(
      'A folga da pausa já passou: a ativação pode ser aplicada.',
    )
    expect(creationCutDrainText('2026-12-08T12:12:30.000Z', now)).toContain('faltam 13 minutos')
    expect(creationCutErrorMessage({ code: 'OUTRO', message: 'Recusado pelo Members.' })).toBe(
      'Recusado pelo Members.',
    )
    expect(creationCutErrorMessage(null)).toBe('Algo deu errado. Nada foi feito. Tente de novo.')
    expect(creationCutSummaryLabel('desconhecido')).toBe('desconhecido')
  })
})
