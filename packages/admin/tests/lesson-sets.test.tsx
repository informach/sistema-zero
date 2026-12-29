import { afterEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { LessonSetCourseOption, LessonSetView } from '@sistemazero/core/lesson-sets'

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
const { LessonSetsClient } = await import('../src/app/admin/conjuntos/lesson-sets-client')

/**
 * Conteúdo › Conjuntos (Famílias e Escolas, lote 18; contrato
 * `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2.7, 12.1 e 15.6): a lista e os
 * filtros, criar com o nome sugerido, as aulas na ordem do curso com a despublicada marcada,
 * publicar recusado com a frase do servidor, arquivar e voltar, apagar o rascunho, os avisos e a
 * nota de edição, e a faixa de leitura para staff. O BFF é falso (o `fetch`).
 */

const NAVE = 'a1a1a1a1-1111-4111-8111-111111111111'
const FAROL = 'b2b2b2b2-2222-4222-8222-222222222222'
const L1 = 'c0000001-0000-4000-8000-000000000001'
const L2 = 'c0000002-0000-4000-8000-000000000002'
const L3 = 'c0000003-0000-4000-8000-000000000003'
const L4 = 'c0000004-0000-4000-8000-000000000004'
const F1 = 'd0000001-0000-4000-8000-000000000001'
const F2 = 'd0000002-0000-4000-8000-000000000002'
const F3 = 'd0000003-0000-4000-8000-000000000003'
const DRAFT = 'e0000001-0000-4000-8000-000000000001'
const IN_USE = 'e0000002-0000-4000-8000-000000000002'
const ARCHIVED = 'e0000003-0000-4000-8000-000000000003'
const CREATED = 'e0000004-0000-4000-8000-000000000004'

const COURSES: LessonSetCourseOption[] = [
  {
    id: NAVE,
    title: 'Nave Contra Asteroides',
    slug: 'nave-contra-asteroides',
    status: 'published',
    lessons: [
      { id: L1, number: 1, title: 'A nave se move', available: true },
      { id: L2, number: 2, title: 'A nave atira', available: true },
      { id: L3, number: 3, title: 'Os asteroides caem', available: false },
      { id: L4, number: 4, title: 'O placar', available: true },
    ],
  },
  {
    id: FAROL,
    title: 'A Chave do Farol',
    slug: 'a-chave-do-farol',
    status: 'published',
    lessons: [
      { id: F1, number: 1, title: 'O farol apagado', available: true },
      { id: F2, number: 2, title: 'A chave', available: true },
      { id: F3, number: 3, title: 'A porta', available: true },
    ],
  },
]

const nave = { id: NAVE, title: 'Nave Contra Asteroides', slug: 'nave-contra-asteroides' }
const farol = { id: FAROL, title: 'A Chave do Farol', slug: 'a-chave-do-farol' }

function lessonSet(over: Partial<LessonSetView> = {}): LessonSetView {
  return {
    id: DRAFT,
    course: { ...nave, status: 'published' },
    title: 'Nave Contra Asteroides, aulas 1 e 2',
    description: null,
    meetings: null,
    status: 'rascunho',
    lessons: [
      { id: L1, number: 1, title: 'A nave se move', available: true },
      { id: L2, number: 2, title: 'A nave atira', available: true },
    ],
    skills: ['passos'],
    issues: [],
    usable: false,
    createdAt: '2026-11-29T12:00:00.000Z',
    updatedAt: '2026-11-29T12:00:00.000Z',
    ...over,
  }
}

const draftSet = lessonSet()
const inUseSet = lessonSet({
  id: IN_USE,
  course: { ...farol, status: 'published' },
  title: 'A Chave do Farol, aulas 1 a 3',
  meetings: 2,
  status: 'publicado',
  lessons: [
    { id: F1, number: 1, title: 'O farol apagado', available: true },
    { id: F2, number: 2, title: 'A chave', available: true },
    { id: F3, number: 3, title: 'A porta', available: true },
  ],
  skills: ['passos', 'testar'],
  usable: true,
})
const archivedSet = lessonSet({
  id: ARCHIVED,
  title: 'Nave, revisão',
  status: 'arquivado',
  lessons: [
    { id: L2, number: 2, title: 'A nave atira', available: true },
    { id: L3, number: 3, title: 'Os asteroides caem', available: false },
  ],
  skills: [],
  issues: ['aula-fora-do-ar'],
})
const ALL_SETS = [draftSet, inUseSet, archivedSet]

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

/** A lista e os cursos (o resto o caso responde). */
function baseFetch(
  sets: (url: string) => LessonSetView[] = () => ALL_SETS,
  more: (call: Call) => Response | undefined = () => undefined,
) {
  mockFetch((call) => {
    const answer = more(call)
    if (answer) return answer
    if (call.url === '/api/members/lesson-sets/courses') return Response.json({ courses: COURSES })
    if (call.method === 'GET' && call.url.startsWith('/api/members/lesson-sets'))
      return call.url.startsWith('/api/members/lesson-sets/')
        ? undefined
        : Response.json({ sets: sets(call.url) })
    return undefined
  })
}

const flush = () => act(async () => new Promise((r) => setTimeout(r, 0)))

async function mount(role = 'admin') {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  await act(async () => root.render(<LessonSetsClient currentRole={role} />))
  await flush()
  await flush()
  return { container, root }
}

const text = () => document.body.textContent ?? ''
const buttons = (label: string, scope: ParentNode = document) =>
  [...scope.querySelectorAll('button')].filter((b) => b.textContent?.trim() === label)
const form = () => document.querySelector('[data-testid="conjunto-form"]')
const listGets = () =>
  calls.filter((c) => c.method === 'GET' && /^\/api\/members\/lesson-sets(\?|$)/.test(c.url))
const click = async (el: Element | undefined | null) => {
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
const submit = async (el: Element | null) => {
  if (!el) throw new Error('formulário não encontrado')
  await act(async () => {
    el.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }))
  })
  await flush()
  await flush()
}
/** A caixa da aula pelo texto da etiqueta. */
const lessonBox = (label: string) =>
  [...document.querySelectorAll('[data-testid="conjunto-aulas"] label')]
    .find((l) => l.textContent?.trim() === label)
    ?.querySelector('input') ?? null
const openSet = async (title: string) => {
  const row = [...document.querySelectorAll('[data-testid="conjunto"]')].find((r) =>
    r.textContent?.includes(title),
  )
  await click(row ? buttons(title, row)[0] : undefined)
}

afterEach(() => {
  globalThis.fetch = originalFetch
  document.body.innerHTML = ''
})

describe('lote 18: Conteúdo › Conjuntos', () => {
  test('a lista: título, subtítulo, colunas, estado, avisos e resumo; os filtros vão ao BFF', async () => {
    baseFetch((url) => {
      const params = new URL(url, 'https://admin.test').searchParams
      return ALL_SETS.filter(
        (s) =>
          (!params.get('status') || s.status === params.get('status')) &&
          (!params.get('courseId') || s.course.id === params.get('courseId')),
      )
    })
    const { root } = await mount()
    try {
      expect(document.querySelector('h1')?.textContent).toBe('Conjuntos de aulas')
      expect(text()).toContain(
        'Grupos de aulas de um curso, montados pela equipe. Na escola viram tarefa; na clínica e no projeto, plano combinado.',
      )
      expect(buttons('Novo conjunto')).toHaveLength(1)
      const headers = [...document.querySelectorAll('thead th')].map((th) => th.textContent)
      expect(headers).toEqual(['Nome', 'Curso', 'Aulas', 'Estado', 'Avisos', 'Resumo'])
      const rows = [...document.querySelectorAll('[data-testid="conjunto"]')]
      expect(rows).toHaveLength(3)
      const [draft, inUse, archived] = rows.map((r) =>
        [...r.querySelectorAll('th, td')].map((c) => c.textContent),
      )
      expect(draft).toEqual([
        'Nave Contra Asteroides, aulas 1 e 2',
        'Nave Contra Asteroides',
        '2',
        'Rascunho',
        'Nenhum',
        '2 aulas gravadas. Pratica pensar em passos.',
      ])
      expect(inUse).toEqual([
        'A Chave do Farol, aulas 1 a 3',
        'A Chave do Farol',
        '3',
        'Em uso',
        'Nenhum',
        '3 aulas gravadas, para cerca de 2 encontros com a turma. Pratica pensar em passos e testar e corrigir.',
      ])
      expect(archived?.[3]).toBe('Arquivado')
      expect(archived?.[4]).toBe(
        'Uma aula deste conjunto saiu do ar. Ele não aparece para novas tarefas até a aula voltar ou sair do conjunto.',
      )
      expect(archived?.[5]).toBe('2 aulas gravadas. As aulas ainda não têm habilidades marcadas.')

      // O filtro por estado e depois por curso.
      await click(buttons('Em uso')[0])
      expect(listGets().at(-1)?.url).toBe('/api/members/lesson-sets?status=publicado')
      expect(document.querySelectorAll('[data-testid="conjunto"]')).toHaveLength(1)
      await setValue(document.querySelector('#conj-filtro-curso'), NAVE)
      await flush()
      expect(listGets().at(-1)?.url).toBe(
        `/api/members/lesson-sets?courseId=${NAVE}&status=publicado`,
      )
      expect(text()).toContain('Nenhum conjunto com este filtro')
      await click(buttons('Todos')[0])
      expect(listGets().at(-1)?.url).toBe(`/api/members/lesson-sets?courseId=${NAVE}`)
      expect(document.querySelectorAll('[data-testid="conjunto"]')).toHaveLength(2)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('criar: as aulas na ordem do curso, a despublicada marcada, o nome sugerido e a régua do core', async () => {
    const created = lessonSet({
      id: CREATED,
      title: 'Nave Contra Asteroides, aulas 1, 2 e 4',
      lessons: [
        { id: L1, number: 1, title: 'A nave se move', available: true },
        { id: L2, number: 2, title: 'A nave atira', available: true },
        { id: L4, number: 4, title: 'O placar', available: true },
      ],
      skills: ['passos', 'testar'],
    })
    baseFetch(undefined, (call) =>
      call.method === 'POST' && call.url === '/api/members/lesson-sets'
        ? Response.json({ set: created }, { status: 201 })
        : undefined,
    )
    const { root } = await mount()
    try {
      await click(buttons('Novo conjunto')[0])
      expect(form()?.querySelector('h2')?.textContent).toBe('Novo conjunto')
      expect(text()).toContain('Escolha o curso para ver as aulas.')

      // Sem curso: a recusa da régua no campo, nada é enviado.
      await submit(form())
      expect(text()).toContain('Escolha um curso gravado para crianças.')
      expect(calls.some((c) => c.method === 'POST')).toBe(false)

      await setValue(document.querySelector('#conj-curso'), NAVE)
      const labels = [...document.querySelectorAll('[data-testid="conjunto-aulas"] label')].map(
        (l) => l.textContent?.trim(),
      )
      expect(labels).toEqual([
        'Aula 1 · A nave se move',
        'Aula 2 · A nave atira',
        'Aula 3 · Os asteroides caem · fora do ar',
        'Aula 4 · O placar',
      ])

      // Sem aulas: a régua recusa.
      await submit(form())
      expect(text()).toContain('Um conjunto tem de 1 a 12 aulas.')
      expect(calls.some((c) => c.method === 'POST')).toBe(false)

      // Marcadas fora de ordem: o nome segue os números, e a ordem do curso vale.
      await click(lessonBox('Aula 4 · O placar'))
      await click(lessonBox('Aula 2 · A nave atira'))
      expect((document.querySelector('#conj-nome') as HTMLInputElement).value).toBe(
        'Nave Contra Asteroides, aulas 2 e 4',
      )
      await click(lessonBox('Aula 1 · A nave se move'))
      expect((document.querySelector('#conj-nome') as HTMLInputElement).value).toBe(
        'Nave Contra Asteroides, aulas 1, 2 e 4',
      )
      // Antes de salvar, a prévia diz que as habilidades vêm depois.
      expect(document.querySelector('[data-testid="conjunto-previa-depois"]') === null).toBe(false)

      await submit(form())
      expect(calls.find((c) => c.method === 'POST')).toEqual({
        url: '/api/members/lesson-sets',
        method: 'POST',
        body: {
          courseId: NAVE,
          title: 'Nave Contra Asteroides, aulas 1, 2 e 4',
          description: null,
          meetings: null,
          lessonIds: [L1, L2, L4],
        },
      })
      // O formulário vira o do rascunho guardado, com as ações dele e a prévia das habilidades.
      expect(form()?.querySelector('h2')?.textContent).toBe(
        'Nave Contra Asteroides, aulas 1, 2 e 4',
      )
      expect(buttons('Publicar')).toHaveLength(1)
      expect(buttons('Apagar o rascunho')).toHaveLength(1)
      expect(document.querySelector('[data-testid="conjunto-previa"]')?.textContent).toBe(
        'Na escola: 3 aulas gravadas. Pratica pensar em passos e testar e corrigir.Na clínica e no projeto: 3 aulas gravadas. Pratica pensar em passos e testar e corrigir.',
      )
      // O rascunho não tem a nota de edição (nada foi passado com ele).
      expect(document.querySelector('[data-testid="conjunto-nota"]') === null).toBe(true)
      // A lista lê de novo.
      expect(listGets()).toHaveLength(2)
      // A tela passa a editar o rascunho criado: dá para começar outro conjunto.
      expect(buttons('Novo conjunto')).toHaveLength(1)
      expect(buttons('Salvar as mudanças')).toHaveLength(1)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('o nome editado fica; "Usar o nome sugerido" volta à sugestão', async () => {
    baseFetch()
    const { root } = await mount()
    try {
      await click(buttons('Novo conjunto')[0])
      await setValue(document.querySelector('#conj-curso'), FAROL)
      await click(lessonBox('Aula 1 · O farol apagado'))
      await setValue(document.querySelector('#conj-nome'), 'Farol para a turma do 4º ano')
      await click(lessonBox('Aula 2 · A chave'))
      expect((document.querySelector('#conj-nome') as HTMLInputElement).value).toBe(
        'Farol para a turma do 4º ano',
      )
      await click(buttons('Usar o nome sugerido: A Chave do Farol, aulas 1 e 2')[0])
      expect((document.querySelector('#conj-nome') as HTMLInputElement).value).toBe(
        'A Chave do Farol, aulas 1 e 2',
      )
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('editar manda só o que mudou e avisa das mudanças não salvas', async () => {
    baseFetch(undefined, (call) =>
      call.method === 'PATCH' && call.url === `/api/members/lesson-sets/${DRAFT}`
        ? Response.json({ set: lessonSet({ description: 'Para começar o semestre.' }) })
        : undefined,
    )
    const { root } = await mount()
    try {
      await openSet('Nave Contra Asteroides, aulas 1 e 2')
      const save = buttons('Salvar as mudanças')[0]
      expect(save?.disabled).toBe(true)
      expect(document.querySelector('[data-testid="conjunto-pendente"]') === null).toBe(true)
      await setValue(document.querySelector('#conj-descricao'), '  Para começar   o semestre. ')
      expect(document.querySelector('[data-testid="conjunto-pendente"]') === null).toBe(false)
      await submit(form())
      expect(calls.filter((c) => c.method === 'PATCH')).toEqual([
        {
          url: `/api/members/lesson-sets/${DRAFT}`,
          method: 'PATCH',
          body: { description: 'Para começar o semestre.' },
        },
      ])
      expect((document.querySelector('#conj-descricao') as HTMLTextAreaElement).value).toBe(
        'Para começar o semestre.',
      )
      expect(buttons('Salvar as mudanças')[0]?.disabled).toBe(true)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('publicar recusado: a frase do servidor e o conjunto lido de novo', async () => {
    const phrase = 'Para publicar, todas as aulas precisam estar no ar e o curso, publicado.'
    let reads = 0
    baseFetch(undefined, (call) => {
      if (call.method === 'PATCH')
        return Response.json(
          { error: { code: 'LESSON_SET_STATE', message: phrase } },
          { status: 409 },
        )
      if (call.method === 'GET' && call.url === `/api/members/lesson-sets/${DRAFT}`) {
        reads++
        return Response.json({ set: lessonSet({ issues: ['aula-fora-do-ar'] }) })
      }
      return undefined
    })
    const { root } = await mount()
    try {
      await openSet('Nave Contra Asteroides, aulas 1 e 2')
      await click(buttons('Publicar')[0])
      expect(calls.find((c) => c.method === 'PATCH')).toEqual({
        url: `/api/members/lesson-sets/${DRAFT}`,
        method: 'PATCH',
        body: { status: 'publicado' },
      })
      expect(form()?.querySelector('[role="alert"]')?.textContent).toBe(phrase)
      expect(reads).toBe(1)
      // A releitura traz o aviso; o conjunto continua rascunho.
      expect(document.querySelector('[data-testid="conjunto-avisos"]')?.textContent).toBe(
        'Uma aula deste conjunto saiu do ar. Ele não aparece para novas tarefas até a aula voltar ou sair do conjunto.',
      )
      expect(form()?.textContent).toContain('Rascunho')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('arquivar e voltar a usar; o em uso tem a nota de edição', async () => {
    baseFetch(undefined, (call) => {
      if (call.method !== 'PATCH' || call.url !== `/api/members/lesson-sets/${IN_USE}`)
        return undefined
      const status = (call.body as { status?: string }).status
      return Response.json({
        set: { ...inUseSet, status: status === 'arquivado' ? 'arquivado' : 'publicado' },
      })
    })
    const { root } = await mount()
    try {
      await openSet('A Chave do Farol, aulas 1 a 3')
      expect(document.querySelector('[data-testid="conjunto-nota"]')?.textContent).toBe(
        'Mudar o conjunto não muda as tarefas e os planos que já existem.',
      )
      expect(buttons('Publicar')).toHaveLength(0)
      expect(buttons('Apagar o rascunho')).toHaveLength(0)
      await click(buttons('Arquivar')[0])
      expect(calls.filter((c) => c.method === 'PATCH').map((c) => c.body)).toEqual([
        { status: 'arquivado' },
      ])
      expect(form()?.textContent).toContain('Arquivado')
      expect(buttons('Arquivar')).toHaveLength(0)
      await click(buttons('Voltar a usar')[0])
      expect(calls.filter((c) => c.method === 'PATCH').map((c) => c.body)).toEqual([
        { status: 'arquivado' },
        { status: 'publicado' },
      ])
      expect(form()?.textContent).toContain('Em uso')
      expect(buttons('Arquivar')).toHaveLength(1)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('apagar o rascunho pede confirmação, apaga e fecha o formulário', async () => {
    baseFetch(undefined, (call) =>
      call.method === 'DELETE' && call.url === `/api/members/lesson-sets/${DRAFT}`
        ? new Response(null, { status: 204 })
        : undefined,
    )
    const { root } = await mount()
    try {
      await openSet('Nave Contra Asteroides, aulas 1 e 2')
      await click(buttons('Apagar o rascunho', form() ?? document)[0])
      const dialog = document.querySelector('[role="dialog"]')
      expect(dialog?.textContent).toContain(
        'Nave Contra Asteroides, aulas 1 e 2 sai da lista de conjuntos. Não dá para desfazer.',
      )
      expect(calls.some((c) => c.method === 'DELETE')).toBe(false)
      await click(buttons('Apagar o rascunho', dialog ?? document)[0])
      expect(calls.filter((c) => c.method === 'DELETE').map((c) => c.url)).toEqual([
        `/api/members/lesson-sets/${DRAFT}`,
      ])
      expect(form() === null).toBe(true)
      expect(listGets()).toHaveLength(2)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('os avisos do conjunto e a aula fora do ar marcada no formulário', async () => {
    baseFetch()
    const { root } = await mount()
    try {
      await openSet('Nave, revisão')
      expect(document.querySelector('[data-testid="conjunto-avisos"]')?.textContent).toBe(
        'Uma aula deste conjunto saiu do ar. Ele não aparece para novas tarefas até a aula voltar ou sair do conjunto.',
      )
      expect(document.querySelector('[data-testid="conjunto-nota"]') === null).toBe(false)
      expect(lessonBox('Aula 3 · Os asteroides caem · fora do ar')?.checked).toBe(true)
      expect(lessonBox('Aula 1 · A nave se move')?.checked).toBe(false)
      expect(buttons('Voltar a usar')).toHaveLength(1)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('staff: a faixa de só leitura, sem "Novo conjunto", e o conjunto aberto sem poder mudar', async () => {
    baseFetch()
    const { root } = await mount('staff')
    try {
      expect(text()).toContain('Só leitura.')
      expect(buttons('Novo conjunto')).toHaveLength(0)
      await openSet('Nave Contra Asteroides, aulas 1 e 2')
      expect(form() === null).toBe(false)
      const fieldset = form()?.querySelector('fieldset')
      expect(fieldset instanceof HTMLFieldSetElement && fieldset.disabled).toBe(true)
      expect(buttons('Salvar as mudanças')).toHaveLength(0)
      expect(buttons('Publicar')).toHaveLength(0)
      expect(buttons('Apagar o rascunho')).toHaveLength(0)
      expect(buttons('Fechar')).toHaveLength(1)
      // A prévia das habilidades também aparece para quem só lê.
      expect(document.querySelector('[data-testid="conjunto-previa"]')?.textContent).toContain(
        'Na escola: 2 aulas gravadas. Pratica pensar em passos.',
      )
      await click(buttons('Fechar')[0])
      expect(form() === null).toBe(true)
      expect(calls.some((c) => c.method !== 'GET')).toBe(false)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('a lista que não carrega diz isso e tenta de novo', async () => {
    let reads = 0
    mockFetch((call) => {
      if (call.url === '/api/members/lesson-sets/courses') return Response.json({ courses: [] })
      if (call.url === '/api/members/lesson-sets') {
        reads++
        return reads === 1
          ? Response.json({ error: { code: 'X', message: 'x' } }, { status: 503 })
          : Response.json({ sets: [] })
      }
      return undefined
    })
    const { root } = await mount()
    try {
      expect(text()).toContain('Não conseguimos carregar os conjuntos')
      await click(buttons('Tentar de novo')[0])
      expect(text()).toContain('Nenhum conjunto ainda')
    } finally {
      await act(async () => root.unmount())
    }
  })
})
