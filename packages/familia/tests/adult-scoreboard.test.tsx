import { afterEach, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { RankingClient } from '../src/app/(app)/ranking/ranking-client'
import { readAdultScoreboard } from '../src/lib/adult-scoreboard'

afterEach(cleanup)

const denied = { status: 403, body: { error: { code: 'RANKING_NOT_IN_PLAN' } } }
const free = { state: 'not-in-plan' } as const
const unavailable = { state: 'unavailable' } as const

test('somente a recusa explícita do plano é definitiva e só a vitrine adulta é aceita', () => {
  const interpret = readAdultScoreboard<{ audience?: string; error?: { code: string } }>
  expect(interpret(denied)).toEqual(free)
  for (const response of [
    null,
    { ...denied, status: 503 },
    { status: 403, body: { error: { code: 'ACCESS_DENIED' } } },
    { status: 200, body: { audience: 'kids' } },
    { status: 200, body: {} },
  ])
    expect(interpret(response)).toEqual(unavailable)
  const data = { audience: 'adult' }
  expect(interpret({ status: 200, body: data })).toEqual({ state: 'ok', data })
})

test('o plano sem ranking nem liga dispensa nova tentativa e não oferece participação', () => {
  render(<RankingClient viewerId="responsavel" initial={free} league={free} />)
  expect(screen.getByText('Seu plano não inclui o ranking geral.')).toBeTruthy()
  expect(screen.getByText('Seu plano não inclui a liga semanal.')).toBeTruthy()
  expect(screen.queryByRole('switch')).toBeNull()
  expect(screen.queryByText(/Tente atualizar/)).toBeNull()
})

test('preserva a leitura de cada placar e descarta a página anterior ao perder o acesso', () => {
  const ranking = { items: [], total: 0, limit: 20, nextCursor: null, me: null }
  const { rerender } = render(
    <RankingClient initial={{ state: 'ok', data: ranking }} league={unavailable} />,
  )
  expect(screen.getByText(/Conquiste XP/)).toBeTruthy()
  expect(screen.getByText(/Liga indisponível/)).toBeTruthy()
  rerender(<RankingClient initial={free} league={unavailable} />)
  expect(screen.queryByText(/Conquiste XP/)).toBeNull()
  expect(screen.getByText(/não inclui o ranking/)).toBeTruthy()
  expect(screen.getByText(/Liga indisponível/)).toBeTruthy()
  rerender(<RankingClient initial={unavailable} league={free} />)
  expect(screen.getByText(/Ranking indisponível/)).toBeTruthy()
  expect(screen.getByText(/não inclui a liga/)).toBeTruthy()
})

test('a conferência é pendente somente para o 409 de classificação e em cada placar', () => {
  const body = { error: { code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' } }
  const review = { state: 'classification-required' } as const
  expect(readAdultScoreboard({ status: 409, body: { ...body, audience: 'adult' } })).toEqual(review)
  expect(readAdultScoreboard({ status: 503, body: { ...body, audience: 'adult' } })).toEqual(
    unavailable,
  )
  expect(readAdultScoreboard({ status: 409, body: { audience: 'adult' } })).toEqual(unavailable)
  const { rerender } = render(<RankingClient initial={review} league={free} />)
  expect(screen.getByText(/ranking aguarda a conferência/i)).toBeTruthy()
  expect(screen.getByText(/não inclui a liga/)).toBeTruthy()
  expect(screen.queryByText(/Tente atualizar/)).toBeNull()
  rerender(<RankingClient initial={unavailable} league={review} />)
  expect(screen.getByText(/liga aguarda a conferência/i)).toBeTruthy()
  expect(screen.getByText(/Ranking indisponível/)).toBeTruthy()
})
