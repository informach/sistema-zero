import { afterEach, describe, expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
if (window.location.href === 'about:blank') {
  ;(window as unknown as { happyDOM: { setURL(url: string): void } }).happyDOM.setURL(
    'http://localhost/',
  )
}
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { PublicacaoClient } = await import('../src/app/admin/publicacao/publicacao-client')

/** Tela da Publicação (melhoria do admin, Lote 8): quadro, item aberto e a trava de publicar. */
const HELENA = '11111111-1111-4111-8111-111111111111'
const JULIO = '22222222-2222-4222-8222-222222222222'
const COURSE = '33333333-3333-4333-8333-333333333333'
const originalFetch = globalThis.fetch

const base = {
  audience: 'kids',
  reviewer: null,
  dueOn: null,
  origin: 'Dúvidas da aula 3',
  notes: null,
  checks: [],
  version: 1,
  createdBy: { userId: HELENA, name: 'Helena' },
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  publishedAt: null,
}
const atividade = {
  ...base,
  id: '44444444-4444-4444-8444-444444444444',
  kind: 'atividade',
  title: 'Corrida de regras',
  stage: 'qualificacao',
  target: null,
  author: { userId: HELENA, name: 'Helena' },
}
const curso = {
  ...base,
  id: '55555555-5555-4555-8555-555555555555',
  kind: 'curso',
  title: 'Vilão em aliado',
  stage: 'producao',
  audience: 'adult',
  target: { kind: 'course', id: COURSE, parentId: null },
  author: { userId: JULIO, name: 'Júlio' },
}

function stub(routes: Record<string, unknown>) {
  globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input)
    const method = init?.method ?? 'GET'
    const key =
      Object.keys(routes).find(
        (prefix) =>
          prefix.startsWith(`${method} `) && url.startsWith(prefix.slice(method.length + 1)),
      ) ?? Object.keys(routes).find((prefix) => url.startsWith(prefix))
    return Promise.resolve(
      new Response(JSON.stringify(key ? routes[key] : {}), {
        status: key ? 200 : 404,
        headers: { 'content-type': 'application/json' },
      }),
    )
  }) as typeof fetch
}

async function settle() {
  for (let i = 0; i < 6; i += 1)
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })
}

async function montar(role = 'staff', userId = HELENA) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<PublicacaoClient currentUser={{ id: userId, role }} />))
  await settle()
  return { container, root }
}

function buttonStartingWith(title: string) {
  return [...document.querySelectorAll('button')].find((button) =>
    button.textContent?.startsWith(title),
  ) as HTMLButtonElement
}

function buttonNamed(name: string) {
  return [...document.querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === name,
  ) as HTMLButtonElement
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('Publicação', () => {
  test('o quadro mostra as cinco etapas e cada item com tipo, público e qualificação', async () => {
    stub({
      '/api/editorial/items': { items: [atividade, curso], capped: false },
      '/api/editorial/people': { people: [] },
    })
    const { container, root } = await montar()
    const headings = [...container.querySelectorAll('h2')].map((h) => h.textContent)
    expect(headings).toEqual([
      'Pauta (0)',
      'Autoria e revisão (0)',
      'Produção (1)',
      'Qualificação (1)',
      'Publicado (0)',
    ])
    const card = buttonStartingWith('Corrida de regras')
    expect(card.textContent).toContain('Atividade de biblioteca · Kids')
    expect(card.textContent).toContain('Qualificação 0 de 8')
    expect(card.textContent).toContain('Quem faz: Helena')
    await act(async () => root.unmount())
  })

  test('quem fez não marca a própria revisão final, e Publicar espera a lista completa', async () => {
    stub({
      '/api/editorial/items': { items: [atividade], capped: false },
      '/api/editorial/people': { people: [] },
    })
    const { root } = await montar('staff', HELENA)
    await act(async () => buttonStartingWith('Corrida de regras').click())
    await settle()
    const final = document.querySelector('#conferencia-revisao_final') as HTMLInputElement
    expect(final.disabled).toBe(true)
    const text = document.body.textContent ?? ''
    expect(text).toContain('Quem fez o conteúdo não marca a própria revisão.')
    const acessibilidade = document.querySelector('#conferencia-acessibilidade') as HTMLInputElement
    expect(acessibilidade.disabled).toBe(false)
    expect(buttonNamed('Publicar').disabled).toBe(true)
    // Sem conteúdo ligado, nada vai ao ar pelo quadro: o texto não promete o que não acontece.
    expect(text).toContain('Sem conteúdo ligado, Publicar só fecha o item no quadro')
    expect(text.includes('quem tem o plano vê')).toBe(false)
    expect(text).toContain('Faltam 8 conferências.')
    await act(async () => root.unmount())
  })

  test('item com curso ligado publica pelo editor e mostra quem faz e quem revisa', async () => {
    stub({
      '/api/editorial/items': { items: [curso], capped: false },
      '/api/editorial/people': { people: [] },
      '/api/editorial/content-roles': {
        targetKind: 'course',
        targetId: COURSE,
        roles: [{ person: { userId: JULIO, name: 'Júlio' }, role: 'autor' }],
      },
    })
    const { root } = await montar('staff', HELENA)
    await act(async () => buttonStartingWith('Vilão em aliado').click())
    await settle()
    const link = [...document.querySelectorAll('a')].find(
      (anchor) => anchor.textContent === 'Abrir o conteúdo para publicar',
    )
    expect(link?.getAttribute('href')).toBe(`/admin/membros/cursos/${COURSE}`)
    // Conteúdo que já está no ar fecha pelo quadro, mas só com a lista completa.
    expect(buttonNamed('Já está no ar: fechar').disabled).toBe(true)
    const text = document.body.textContent ?? ''
    expect(text).toContain('Publicar no editor do conteúdo já entra na assinatura')
    expect(text).toContain('Júlio: Autoria')
    // Quem é da equipe vê, mas só a administração muda autoria e revisão.
    expect(buttonNamed('Adicionar').disabled).toBe(true)
    expect(text).toContain('Só a administração muda quem faz e quem revisa.')
    await act(async () => root.unmount())
  })

  test('falha ao carregar mostra o aviso, não um quadro vazio', async () => {
    stub({ '/api/editorial/people': { people: [] } })
    const { container, root } = await montar()
    expect(container.textContent).toContain('os itens da Publicação')
    expect(container.textContent?.includes('A esteira está vazia')).toBe(false)
    await act(async () => root.unmount())
  })

  test('marcar uma conferência não apaga o que a pessoa digitou e ainda não salvou', async () => {
    const marcado = {
      ...atividade,
      checks: [
        {
          key: 'acessibilidade',
          doneBy: { userId: HELENA, name: 'Helena' },
          doneAt: '2026-12-03T12:00:00.000Z',
          note: null,
        },
      ],
    }
    stub({
      [`PUT /api/editorial/items/${atividade.id}/checks/acessibilidade`]: marcado,
      '/api/editorial/items': { items: [atividade], capped: false },
      '/api/editorial/people': { people: [] },
    })
    const { root } = await montar('staff', HELENA)
    await act(async () => buttonStartingWith('Corrida de regras').click())
    await settle()
    const notas = document.querySelector('#item-notas') as HTMLTextAreaElement
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set
      setter?.call(notas, 'Testar com a turma de quinta')
      notas.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () =>
      (document.querySelector('#conferencia-acessibilidade') as HTMLInputElement).click(),
    )
    await settle()
    expect(document.body.textContent?.includes('Feito por Helena')).toBe(true)
    expect((document.querySelector('#item-notas') as HTMLTextAreaElement).value).toBe(
      'Testar com a turma de quinta',
    )
    await act(async () => root.unmount())
  })

  test('sem a lista da equipe, a tela avisa em vez de oferecer só "Ninguém ainda"', async () => {
    stub({ '/api/editorial/items': { items: [atividade], capped: false } })
    const { container, root } = await montar()
    expect(container.textContent).toContain('a lista da equipe')
    await act(async () => root.unmount())
  })

  test('o professor: sem "Novo item" e sem carregar a lista de pessoas da equipe', async () => {
    const calls: string[] = []
    stub({ '/api/editorial/items': { items: [atividade, curso], capped: false } })
    const original = globalThis.fetch
    globalThis.fetch = ((input: string | URL | Request, init?: RequestInit) => {
      calls.push(String(input instanceof Request ? input.url : input))
      return original(input, init)
    }) as typeof fetch
    const { container, root } = await montar('professor')
    expect(buttonNamed('Novo item')).toBeUndefined()
    expect(calls.some((url) => url.startsWith('/api/editorial/people'))).toBe(false)
    expect(container.textContent).toContain('Corrida de regras')
    await act(async () => root.unmount())
  })
})
