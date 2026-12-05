import { afterEach, expect, mock, test } from 'bun:test'
import { act, cleanup, render } from '@testing-library/react'
import { forwardRef } from 'react'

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

afterEach(cleanup)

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
