import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { PLAYER_IDS, playerView } from './fixtures/activity-player-view'

/**
 * Jogo de Treino (#37 C) no player: o formato e o nível no alto, as quatro etapas da criança
 * (Construir, Conferir, Jogar, Fechar) com os passos do Construir, a faixa do Zappy com o que
 * falta e os cartões do Contar.
 */
mock.module('server-only', () => ({}))
const { ActivityPlayer } = await import(
  '@sistemazero/member-shell/components/activity-library/activity-player'
)
const { createActivityPlayerApi } = await import(
  '@sistemazero/member-shell/components/activity-library/activity-player-api'
)

const originalFetch = globalThis.fetch
afterEach(() => {
  cleanup()
  globalThis.fetch = originalFetch
})

type Call = { url: string; method: string; body: unknown }
function fakeFetch(handler: (call: Call) => Response) {
  const calls: Call[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = {
      url: String(input),
      method: init?.method ?? 'GET',
      body: init?.body ? JSON.parse(String(init.body)) : null,
    }
    calls.push(call)
    return handler(call)
  }) as unknown as typeof fetch
  return calls
}

const PROJECT_TEXT = JSON.stringify({ blocksState: { blocks: { blocks: [] } } })
const Workspace = () => <p>estúdio</p>
const PlayStage = ({ title }: { title: string }) => <p>jogo {title}</p>
const EXPLORE = '99999999-aaaa-4999-8999-999999999999'
const STATEMENTS = ['Mudei a regra e o jogo mudou.', 'Tive uma ideia nova.']

/** A atividade do fixture com "Ver o exemplo" antes do Construir e frases no Contar. */
function trainingView() {
  const base = playerView()
  const [build, play, close] = base.content.steps
  if (!build || !play || !close) throw new Error('fixture sem as três etapas')
  return {
    ...base,
    content: {
      ...base.content,
      levels: { from: 2, to: 2 },
      steps: [
        { ...build, id: EXPLORE, title: 'Ver o exemplo', workspace: { kind: 'reflection' } },
        build,
        play,
        { ...close, workspace: { kind: 'reflection', statements: STATEMENTS } },
      ],
    },
    steps: [{ stepId: EXPLORE, stage: 'explore', latestRevision: 0, done: true }, ...base.steps],
  } as typeof base
}

function renderPlayer() {
  return render(
    <ActivityPlayer
      initial={trainingView()}
      api={createActivityPlayerApi('/api/bibliotecas')}
      workspace={Workspace as never}
      playStage={PlayStage}
    />,
  )
}

describe('player do Jogo de Treino', () => {
  test('formato e nível no alto; quatro etapas com os passos do Construir; Zappy diz o que falta', () => {
    fakeFetch(({ url }) =>
      url.includes('/projetos/')
        ? Response.json({ revision: 1, project: {}, text: PROJECT_TEXT })
        : Response.json(playerView()),
    )
    const { container } = renderPlayer()
    expect(screen.queryByText('Completar · Nível 2') !== null).toBe(true)
    const nav = screen.getByRole('navigation', { name: 'Etapas da atividade' })
    const phases = [...nav.querySelectorAll('ol')[0]!.querySelectorAll('button')].map(
      (button) => button.textContent,
    )
    expect(phases).toEqual([
      '1. Construir (feito)',
      '2. Jogar: Jogar o que criou',
      '3. Fechar: Contar o que mudou',
    ])
    // Começa no primeiro passo pendente (Jogar), sem a lista de passos de uma etapa de um passo só.
    expect(screen.queryByRole('list', { name: /Passos de/ }) === null).toBe(true)
    expect(container.querySelector('[data-activity-guidance]')?.textContent).toContain(
      'Jogue a versão mais recente do projeto.',
    )

    fireEvent.click(screen.getByRole('button', { name: '1. Construir (feito)' }))
    const steps = screen.getByRole('list', { name: 'Passos de Construir' })
    expect([...steps.querySelectorAll('button')].map((button) => button.textContent)).toEqual([
      '1 · Ver o exemplo (feito)',
      '2 · Construir a regra (feito)',
    ])
    expect(screen.queryByRole('heading', { level: 2, name: 'Ver o exemplo' }) !== null).toBe(true)
    expect(container.querySelector('[data-activity-guidance]')?.textContent).toContain(
      'Esta etapa já está feita.',
    )
    fireEvent.click(screen.getByRole('button', { name: '2 · Construir a regra (feito)' }))
    expect(screen.queryByRole('heading', { level: 2, name: 'Construir a regra' }) !== null).toBe(
      true,
    )
  })

  test('Contar: as frases escolhidas e as palavras da criança vão num relato só', async () => {
    const calls = fakeFetch(({ url }) =>
      url.includes('/projetos/')
        ? Response.json({ revision: 1, project: {}, text: PROJECT_TEXT })
        : Response.json(playerView()),
    )
    renderPlayer()
    fireEvent.click(screen.getByRole('button', { name: /^3\. Fechar/ }))
    const second = screen.getByRole('button', { name: STATEMENTS[1] })
    const first = screen.getByRole('button', { name: STATEMENTS[0] })
    fireEvent.click(second)
    fireEvent.click(first)
    fireEvent.click(second)
    fireEvent.click(second)
    expect(first.getAttribute('aria-pressed')).toBe('true')
    expect(second.getAttribute('aria-pressed')).toBe('true')
    fireEvent.change(screen.getByLabelText(/Ou conte com as suas palavras/), {
      target: { value: '  Fiz o personagem pular.  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Terminei de contar' }))
    await waitFor(() =>
      expect(calls.some((call) => call.url.endsWith('/participation-records'))).toBe(true),
    )
    expect(calls.find((call) => call.url.endsWith('/participation-records'))?.body).toMatchObject({
      stepId: PLAYER_IDS.close,
      criterionId: null,
      projectRevision: null,
      // A ordem é a da autoria, não a dos toques.
      statement: `${STATEMENTS[0]}\n${STATEMENTS[1]}\nFiz o personagem pular.`,
    })
  })
})
