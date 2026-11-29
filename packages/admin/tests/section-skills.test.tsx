import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'

if (typeof document === 'undefined') GlobalRegistrator.register()
Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', {
  value: true,
  writable: true,
  configurable: true,
})
const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { SectionSkillsField } = await import('../src/components/editor/section-skills-field')
const { parseQuizImport } = await import('../src/lib/lesson-block-import')

/** Mapa de habilidades (Famílias e Escolas, lote 5): a marcação da parte no editor e no quiz em JSON. */

test('marca e desmarca na ordem da lista; sem nenhuma, o campo sai da parte', async () => {
  const changes: unknown[] = []
  let value: ('planejar' | 'dividir' | 'passos' | 'testar' | 'persistir' | 'criar')[] = []
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const render = () =>
    act(async () =>
      root.render(
        <SectionSkillsField
          value={value}
          onChange={(next) => {
            changes.push(next)
            value = next ?? []
          }}
        />,
      ),
    )
  await render()
  const botao = (nome: string) =>
    Array.from(container.querySelectorAll('button')).find((b) => b.textContent === nome) as
      | HTMLButtonElement
      | undefined
  expect(container.querySelectorAll('button')).toHaveLength(6)
  await act(async () => botao('Testar e corrigir')?.click())
  await render()
  await act(async () => botao('Planejar')?.click())
  await render()
  // A ordem é a da lista do core, não a dos cliques.
  expect(changes.at(-1)).toEqual(['planejar', 'testar'])
  expect(botao('Planejar')?.getAttribute('aria-pressed')).toBe('true')
  await act(async () => botao('Planejar')?.click())
  await render()
  await act(async () => botao('Testar e corrigir')?.click())
  expect(changes.at(-1)).toBeUndefined()
  await act(async () => root.unmount())
  container.remove()
})

test('o quiz em JSON aceita as habilidades da questão e recusa as inválidas', () => {
  const doc = (skills: unknown) =>
    JSON.stringify({
      questions: [
        {
          prompt: 'Quantas vezes repete?',
          choices: [
            { label: 'Três', correct: true },
            { label: 'Uma', correct: false },
          ],
          skills,
        },
      ],
    })
  const ok = parseQuizImport(doc(['passos']))
  expect(ok.success).toBe(true)
  if (ok.success) expect(ok.data.questions[0]?.skills).toEqual(['passos'])
  for (const skills of [['voar'], [], ['passos', 'passos']]) {
    const ruim = parseQuizImport(doc(skills))
    expect(ruim.success).toBe(false)
    if (!ruim.success) expect(ruim.errors.join(' ')).toContain('Pergunta 1 > habilidades:')
  }
})

test('a tela do Mapa mostra as seis habilidades e a marcação de cada curso', async () => {
  const { PlatformProvider } = await import('../src/components/admin/platform-provider')
  const { SkillsMapClient } = await import('../src/app/admin/mapa-de-habilidades/skills-map-client')
  const original = globalThis.fetch
  const pedidos: string[] = []
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    pedidos.push(String(input))
    return new Response(
      JSON.stringify({
        courses: [
          {
            courseId: 'c1',
            title: 'A Chave do Farol',
            slug: 'chave',
            status: 'published',
            publishedLessons: 4,
            sections: 10,
            markedSections: 3,
            objectives: 5,
            markedObjectives: 0,
            questions: 0,
            markedQuestions: 0,
            bySkill: { planejar: 2, dividir: 0, passos: 1, testar: 0, persistir: 0, criar: 0 },
          },
        ],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } },
    )
  }) as typeof fetch
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  try {
    await act(async () =>
      root.render(
        <PlatformProvider initialPlatform="kids">
          <SkillsMapClient />
        </PlatformProvider>,
      ),
    )
    for (let i = 0; i < 20 && !container.textContent?.includes('3 de 10'); i++)
      await act(async () => new Promise((resolve) => setTimeout(resolve, 10)))
    const text = container.textContent ?? ''
    for (const titulo of [
      'Planejar',
      'Dividir o problema',
      'Pensar em passos',
      'Testar e corrigir',
      'Persistir',
      'Criar e mostrar',
    ])
      expect(text).toContain(titulo)
    expect(text).toContain('BNCC Computação: EF07CO02')
    expect(text).toContain('3 de 10')
    expect(text).toContain('0 de 5')
    expect(text).toContain('Planejar 2 · Pensar em passos 1')
    // A comunidade é a escolhida no painel (a guardada por outro teste pode ser a dos adultos).
    expect(pedidos).toHaveLength(1)
    const pedido = pedidos[0]
    if (pedido === undefined) throw new Error('A consulta de cobertura não foi feita')
    expect(['kids', 'adult'].map((p) => `/api/members/skills/marcacao?audience=${p}`)).toContain(
      pedido,
    )
  } finally {
    await act(async () => root.unmount())
    container.remove()
    globalThis.fetch = original
  }
})
