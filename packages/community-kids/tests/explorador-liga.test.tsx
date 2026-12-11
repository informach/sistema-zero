import { afterEach, expect, test } from 'bun:test'
import { cleanup, render } from '@testing-library/react'
import { LeagueBoard } from '../src/components/kids/league-board'
import type { LeagueMeView } from '../src/lib/types'

afterEach(cleanup)

const entry = (position: number, isMe = false): LeagueMeView['entries'][number] => ({
  position,
  weeklyXp: 500 - position * 10,
  isMe,
  photoUrl: null,
  firstName: isMe ? 'Davi' : `Colega${position}`,
  profileId: null,
  division: 'bronze',
})
const league: LeagueMeView = {
  tier: 'bronze',
  weekKey: 'w:2026-12-07',
  promotionCount: 3,
  relegationCount: 0,
  entries: [entry(1), entry(2), entry(3, true), entry(4), entry(5)],
  myPosition: 3,
}

test('Explorador: a fila das divisões e a linha de quem sobe, depois do último que sobe', () => {
  const view = render(<LeagueBoard league={league} bandLabel="Explorador" divisoes />)
  const fila = view.getByRole('list', { name: 'As divisões da liga' })
  expect(fila.querySelectorAll('li')).toHaveLength(5)
  expect(fila.querySelector('[aria-current="step"]')?.textContent).toContain('Bronze')
  const linhas = [...(view.container.querySelectorAll('ol')[1]?.querySelectorAll('li') ?? [])]
  expect(linhas.map((li) => li.textContent?.includes('Sobem para a Liga Prata'))).toEqual([
    false,
    false,
    false,
    true,
    false,
    false,
  ])
})

test('as outras faixas seguem sem a fila nem a linha', () => {
  const view = render(<LeagueBoard league={league} bandLabel="Construtor" />)
  expect(view.queryByRole('list', { name: 'As divisões da liga' }) === null).toBe(true)
  expect(view.queryByText(/Sobem para a Liga/) === null).toBe(true)
})
