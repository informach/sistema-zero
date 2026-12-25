import { afterEach, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { PublicProfileView } from '../src/components/kids/public-profile-view'
import type { PublicProfileDTO } from '../src/lib/types'

afterEach(cleanup)
const profile: PublicProfileDTO = {
  profileId: '11111111-1111-4111-8111-111111111111',
  name: 'Ana',
  xp: 42,
  ranking: null,
  badges: [],
  avatar: { style: 'default', slots: {} },
  avatarPhotoUrl: null,
  room: null,
  games: [],
}

test('perfil público: o nome e o XP, sem o posto da Jornada (saiu com as trilhas por faixa)', () => {
  render(<PublicProfileView profile={profile} />)
  expect(screen.getByRole('heading', { name: 'Ana' })).toBeTruthy()
  expect(screen.getByText('42 XP')).toBeTruthy()
  expect(screen.queryAllByText('Faísca').length).toBe(0)
  expect(screen.queryByText('Posto indisponível') === null).toBe(true)
})
