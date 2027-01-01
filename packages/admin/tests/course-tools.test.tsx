import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { checkTools, dizerTool, gameTool, tools } from '@sistemazero/core/course-tools'
import type { CourseTreeView } from '../src/lib/types'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { ToolsTab } = await import('../src/components/editor/course-tools')

test('Ferramentas respeita a leitura e salva na ordem da prévia', async () => {
  const saved: unknown[] = []
  const original = globalThis.fetch
  const div = document.createElement('div')
  document.body.append(div)
  const root = createRoot(div)
  const course = {
    id: 'curso',
    version: 2,
    modules: [],
    slug: 'exemplo',
    title: 'Exemplo',
    status: 'draft',
  } as unknown as CourseTreeView
  const catalog = [gameTool, { ...gameTool, id: 'teste', title: 'Teste', slug: 'teste' }]
  const view = (canWrite: boolean) => (
    <ToolsTab course={course} catalog={catalog} canWrite={canWrite} reload={async () => {}} />
  )
  try {
    globalThis.fetch = Object.assign(
      async (_url: unknown, init?: RequestInit) => {
        saved.push(JSON.parse(String(init?.body)))
        return Response.json({})
      },
      { preconnect: original.preconnect },
    ) as typeof fetch
    await act(async () => root.render(view(false)))
    expect(div.querySelector('fieldset')?.disabled).toBe(true)
    await act(async () => root.render(view(true)))
    const switches = [...div.querySelectorAll<HTMLInputElement>('[role=switch]')]
    expect(switches).toHaveLength(2)
    for (const item of switches) await act(async () => item.click())
    expect(div.textContent).toContain('Nenhuma atividade deste curso recolhe')
    await act(async () =>
      div.querySelector<HTMLButtonElement>('[aria-label="Subir Teste"]')!.click(),
    )
    expect(div.querySelector('.sz-tool-cards h3')?.textContent).toContain('Teste')
    const save = [...div.querySelectorAll('button')].find((x) =>
      x.textContent?.includes('Salvar ferramentas'),
    )!
    await act(async () => save.click())
    expect(saved).toHaveLength(0)
    expect(div.textContent).toContain('Escolha uma aula ou')
    for (const field of div.querySelectorAll('select'))
      await act(async () => {
        field.value = 'start'
        field.dispatchEvent(new Event('change', { bubbles: true }))
      })
    await act(async () => save.click())
    expect(saved).toMatchObject([
      { courseTools: { enabled: ['teste', 'jogo'], release: { teste: null, jogo: null } } },
    ])
  } finally {
    globalThis.fetch = original
    await act(async () => root.unmount())
    div.remove()
  }
})

test('Dizer no Admin e no verificador com uma, duas e três ferramentas', async () => {
  const plan = tools.find((t) => t.id === 'plano') ?? {
    ...gameTool,
    id: 'plano',
    title: 'Plano Telas Aliadas',
    slug: 'plano-telas-aliadas',
    art: 'plano',
  }
  const catalog = [dizerTool, gameTool, plan]
  const div = document.createElement('div')
  document.body.append(div)
  const root = createRoot(div)
  try {
    for (const count of [1, 2, 3]) {
      const enabled = catalog.slice(0, count).map((t) => t.id)
      const course = {
        id: 'curso',
        modules: [],
        version: 2,
        slug: 'teste',
        title: 'Teste',
        status: 'draft',
        courseTools: {
          title: 'Teste',
          enabled,
          release: Object.fromEntries(enabled.map((id) => [id, null])),
        },
      } as unknown as CourseTreeView
      await act(async () =>
        root.render(
          <ToolsTab
            key={count}
            course={course}
            catalog={catalog}
            canWrite
            reload={async () => {}}
          />,
        ),
      )
      expect(div.querySelectorAll('[role=switch][aria-checked=true]')).toHaveLength(count)
      expect(div.querySelectorAll('.sz-tool-cards article')).toHaveLength(count)
      expect(div.querySelector('.sz-tool-cards h3')?.textContent).toContain(dizerTool.title)
      expect(checkTools(enabled, [], catalog).checks).toHaveLength(count)
    }
  } finally {
    await act(async () => root.unmount())
    div.remove()
  }
})
