import { afterEach, expect, test } from 'bun:test'
import type {
  ActivityPlayerView,
  RecordActivityInteractionCommand,
} from '@sistemazero/core/activity-attempts'
import { ActivityPlayer } from '@sistemazero/member-shell/components/activity-library/activity-player'
import { createActivityPlayerApi } from '@sistemazero/member-shell/components/activity-library/activity-player-api'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { questionPlayerView } from './fixtures/activity-question-view'

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})
const unused = () => <p>Projeto não utilizado</p>

function mount(initial: ActivityPlayerView) {
  return render(
    <ActivityPlayer
      initial={initial}
      api={createActivityPlayerApi('/api/bibliotecas')}
      workspace={unused}
      playStage={unused}
    />,
  )
}

function server(
  initial: ActivityPlayerView,
  result: 'passed' | 'recorded' | 'pending',
  review?: { sampleResponse?: string; rubric: string[] },
) {
  let view = initial
  const commands: RecordActivityInteractionCommand[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).endsWith('/interactions')) {
      const body = JSON.parse(String(init?.body)) as RecordActivityInteractionCommand
      commands.push(body)
      view = {
        ...view,
        attempt: { ...view.attempt, version: view.attempt.version + 1 },
        interactions: [
          {
            stepId: body.stepId,
            state: body.state,
            withSupport: body.withSupport,
            result,
            feedback: result === 'pending' ? 'Reservado.' : 'Seu caminho foi registrado.',
            summary: '',
            recordedAt: '2026-12-08T12:00:00.000Z',
            ...(review ? { review } : {}),
          },
        ],
        steps: view.steps.map((step) => ({ ...step, done: true })),
        missing: [],
      }
    }
    if (String(input).endsWith('/complete')) {
      view = {
        ...view,
        attempt: {
          ...view.attempt,
          state: 'completed',
          version: view.attempt.version + 1,
          completedAt: '2026-12-08T12:01:00.000Z',
          completionMode: 'independent',
        },
        interactions: view.interactions?.map((item) => ({
          ...item,
          result: 'passed',
          feedback: 'Agora podemos conferir o resultado.',
        })),
      }
    }
    return Response.json(view)
  }) as typeof fetch
  return commands
}

test('choice requires selection and sends only the option identity', async () => {
  const initial = questionPlayerView('choice')
  const commands = server(initial, 'passed')
  mount(initial)
  expect(screen.getByRole('button', { name: 'Conferir resposta' })).toHaveProperty('disabled', true)
  fireEvent.click(screen.getByRole('radio', { name: '12 peças' }))
  fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }))
  await screen.findByText('Seu caminho foi registrado.')
  expect(commands[0]?.state).toEqual({ kind: 'choice', choiceId: 'doze' })
  expect(Object.keys(commands[0] ?? {})).not.toContain('solution')
  expect(screen.getByRole('button', { name: 'Concluir atividade' })).toHaveProperty(
    'disabled',
    false,
  )
})

test('numeric input preserves the exact decimal or fraction string for server evaluation', async () => {
  const initial = questionPlayerView('numeric')
  const commands = server(initial, 'passed')
  mount(initial)
  const input = screen.getByRole('textbox', { name: 'Comprimento de cada parte' })
  fireEvent.change(input, { target: { value: '3/2 m' } })
  fireEvent.click(screen.getByRole('button', { name: 'Conferir resposta' }))
  await screen.findByText('Seu caminho foi registrado.')
  expect(commands[0]?.state).toEqual({ kind: 'numeric', answer: '3/2 m' })
  fireEvent.change(input, { target: { value: '1,5' } })
  expect(screen.getByRole('button', { name: 'Concluir atividade' })).toHaveProperty(
    'disabled',
    true,
  )
  expect(screen.queryByText('Seu caminho foi registrado.') === null).toBe(true)
})

test('justification shows its rubric without claiming automatic correctness or requiring a sample answer', async () => {
  const initial = questionPlayerView('justification')
  server(initial, 'recorded', {
    rubric: ['Identifica um ponto comum.', 'Confere os dados das duas séries.'],
  })
  mount(initial)
  expect(screen.getByRole('img', { name: /Encontro das retas/ })).toBeDefined()
  expect(screen.queryByText('Pontos para observar') === null).toBe(true)
  fireEvent.change(screen.getByRole('textbox', { name: 'Conte como pensou' }), {
    target: { value: 'Comparei os pontos das duas retas.' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Registrar resposta' }))
  await screen.findByText('Pontos para observar')
  expect(screen.getByText('Identifica um ponto comum.')).toBeDefined()
  expect(screen.queryByText('Um jeito de explicar') === null).toBe(true)
  expect(
    screen.getByText('Seu caminho foi registrado.').parentElement?.className.includes('bg-success'),
  ).toBe(false)
})

test('assessment hides hints and feedback until completion, including a server view refresh', async () => {
  const initial = questionPlayerView('choice', 'assessment')
  server(initial, 'pending')
  mount(initial)
  expect(screen.queryByRole('button', { name: 'Ver uma pista' }) === null).toBe(true)
  fireEvent.click(screen.getByRole('radio', { name: '12 peças' }))
  fireEvent.click(screen.getByRole('button', { name: 'Registrar resposta' }))
  await screen.findByText(
    'Resposta registrada. Você poderá rever os resultados ao concluir a atividade.',
  )
  expect(screen.queryByText('Reservado.') === null).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Concluir atividade' }))
  await screen.findByText('Agora podemos conferir o resultado.')
  expect(screen.getByRole('group', { name: 'Escolha uma resposta' })).toHaveProperty(
    'disabled',
    true,
  )
})
