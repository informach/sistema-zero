import { afterEach, expect, test } from 'bun:test'
import { isPublicInteractiveBlock } from '@sistemazero/core/learning'
import { InteractiveLessonBlock } from '@sistemazero/member-shell/components/learning-activity'
import { cleanup, render, screen } from '@testing-library/react'
import policy from '../../../docs/qa/scene-cleanup-20261201/usage-policy.json'

afterEach(cleanup)

const rawContent = (scene: string) => ({
  kind: 'interactive',
  title: 'Atividade',
  instructions: 'Confira a atividade.',
  hints: [],
  required: false,
  activity: { type: 'experimentation', scene },
})

test.each(
  policy.removedScenes,
)('o player recusa a cena retirada %s antes de montar sua bancada', (scene) => {
  const content = rawContent(scene)
  expect(isPublicInteractiveBlock(content)).toBe(false)
  render(
    <InteractiveLessonBlock
      block={{ id: 'retired', kind: 'interactive', sortOrder: 0, blockRevision: 'r1', content }}
    />,
  )
  expect(screen.getByRole('alert').textContent).toBe(
    'Este bloco precisa de uma configuração válida.',
  )
  expect(screen.queryByRole('button') === null).toBe(true)
  expect(screen.queryByRole('meter') === null).toBe(true)
})

test.each([
  ...policy.manifestScenes,
  'lives',
  'copy-vs-original',
])('a borda pública continua reconhecendo a cena atual ou histórica mantida %s', (scene) =>
  expect(isPublicInteractiveBlock(rawContent(scene))).toBe(true))
