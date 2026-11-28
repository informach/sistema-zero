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
