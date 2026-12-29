import { afterEach, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { forwardRef } from 'react'
import { PLAYER_IDS, playerView } from './activity-player-view'
import { naTela } from './atividade-na-tela'

/**
 * Jogo de Treino no palco de jogar (member-shell): o aviso `sz:round-played` só vale vindo da
 * janela do próprio player, validado e sem repetir rodada. O player de verdade fica de fora.
 */
mock.module('server-only', () => ({}))
mock.module('@sistemazero/studio/player', () => ({
  StudioProjectPlayer: forwardRef<HTMLIFrameElement, { title: string }>(function Fake(props, ref) {
    return <iframe ref={ref} title={props.title} />
  }),
}))
mock.module('@sistemazero/studio/project-validation', () => ({
  sanitizeProjectForHost: (project: unknown) => project,
}))
const { ActivityStudioPlayStage } = await import(
  '@sistemazero/member-shell/components/activity-library/activity-studio-workspace'
)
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

const aviso = (round: number, total = 3) => ({
  type: 'sz:round-played',
  round,
  total,
  correct: true,
  firstTry: false,
})

test('conta só as rodadas novas da janela do player', () => {
  const rounds: number[] = []
  const { container } = render(
    <ActivityStudioPlayStage
      project={{ id: 'p' }}
      title="Treino"
      onRoundPlayed={(round) => rounds.push(round.round)}
    />,
  )
  const player = container.querySelector('iframe')?.contentWindow ?? null
  expect(player !== null).toBe(true)
  const send = (data: unknown, source: unknown) =>
    act(() => {
      window.dispatchEvent(new MessageEvent('message', { data, source: source as Window }))
    })
  send(aviso(1), window) // outra janela (a própria página)
  send(aviso(1), null)
  expect(rounds).toEqual([])
  send(aviso(1), player)
  send(aviso(1), player) // repetido
  send({ ...aviso(2), round: '2' }, player) // torto
  send(aviso(2), player)
  send(aviso(9, 3), player) // fora da faixa
  expect(rounds).toEqual([1, 2])
})

test('sem quem ouça, o aviso não quebra o palco', () => {
  const { container } = render(<ActivityStudioPlayStage project={{ id: 'p' }} title="Treino" />)
  const player = container.querySelector('iframe')?.contentWindow ?? null
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data: aviso(1), source: player as Window }))
  })
  expect(container.querySelector('[role="alert"]') === null).toBe(true)
})

test('trocar dois projetos de revisão igual descarta a rodada do palco anterior', async () => {
  const base = playerView()
  const [buildA, playA, close] = base.content.steps
  if (!buildA || !playA || !close) throw new Error('Fixture incompleta')
  const buildB = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1'
  const playB = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2'
  const view = playerView({
    content: {
      ...base.content,
      steps: [
        buildA,
        playA,
        { ...buildA, id: buildB, title: 'Construir B' },
        {
          ...playA,
          id: playB,
          title: 'Jogar B',
          workspace: { kind: 'playtest', projectStepId: buildB },
        },
        close,
      ],
    },
    steps: [
      ...base.steps.filter((step) => step.stepId !== PLAYER_IDS.close),
      { stepId: buildB, stage: 'create', latestRevision: 1, done: true },
      { stepId: playB, stage: 'play', latestRevision: 1, done: false },
      { stepId: PLAYER_IDS.close, stage: 'close', latestRevision: 0, done: false },
    ],
    missing: [...base.missing, { kind: 'playtest', stepId: playB, criterionId: null }],
  })
  const declarations: unknown[] = []
  const loads: string[] = []
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.includes('/projetos/')) {
        loads.push(url)
        const project = { id: url.endsWith(buildB) ? 'project-B' : 'project-A' }
        return Response.json({ revision: 1, project, text: JSON.stringify(project) })
      }
      if (url.endsWith('/participation-records')) declarations.push(JSON.parse(String(init?.body)))
      return Response.json(view)
    },
    { preconnect: originalFetch.preconnect },
  )
  const { container } = render(
    <ActivityPlayer
      atividade={naTela}
      initial={view}
      api={createActivityPlayerApi('/api/bibliotecas')}
      workspace={() => null}
      playStage={ActivityStudioPlayStage}
    />,
  )
  const frameWindow = () => {
    const frame = container.querySelector('iframe')
    if (!frame?.contentWindow) throw new Error('Palco ausente')
    return frame.contentWindow
  }
  await waitFor(() => expect(loads.length).toBe(1))
  await waitFor(() => expect(container.querySelector('iframe') !== null).toBe(true))
  fireEvent.click(screen.getByRole('button', { name: /: Jogar B/ }))
  await waitFor(() => expect(loads.length).toBe(2))
  await waitFor(() => expect(container.querySelector('iframe') !== null).toBe(true))
  fireEvent.click(screen.getByRole('button', { name: /: Jogar o que criou/ }))
  const previous = frameWindow()
  fireEvent.click(screen.getByRole('button', { name: /: Jogar B/ }))
  await act(async () => {
    window.dispatchEvent(new MessageEvent('message', { data: aviso(1), source: previous }))
  })
  expect(declarations.length).toBe(0)
  expect(frameWindow() === previous).toBe(false)
  await act(async () => {
    window.dispatchEvent(new MessageEvent('message', { data: aviso(1), source: frameWindow() }))
  })
  await waitFor(() => expect(declarations.length).toBe(1))
  expect(declarations[0]).toMatchObject({ stepId: playB, projectRevision: 1 })
  expect(loads.length).toBe(2)
})
