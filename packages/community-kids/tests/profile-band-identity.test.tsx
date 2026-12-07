import { afterEach, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { PublicProfileView } from '../src/components/kids/public-profile-view'
import { UserMenu } from '../src/components/kids/user-menu'
import type { PublicProfileDTO, SessionUserWithAvatar } from '../src/lib/types'

afterEach(cleanup)
const child: SessionUserWithAvatar = {
  id: '11111111-1111-4111-8111-111111111111',
  email: '',
  firstName: 'Ana',
  lastName: '',
  role: 'customer',
  status: 'active',
  avatarUrl: null,
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222', name: 'Ana' },
  kids: { kind: 'student', sessionId: 'badge-session' } as SessionUserWithAvatar['kids'],
}
const profile: PublicProfileDTO = {
  profileId: child.id,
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

test('menu do avatar: a faixa da criança no lugar do posto; sem a faixa, nada inventado', () => {
  const view = render(<UserMenu user={child} gamification={null} bandLabel="Explorador" />)
  fireEvent.click(screen.getByRole('button', { name: 'Conta' }))
  expect(screen.getByText('Faixa Explorador')).toBeTruthy()
  expect(screen.queryByText('Posto indisponível') === null).toBe(true)
  view.unmount()

  render(<UserMenu user={child} gamification={null} />)
  fireEvent.click(screen.getByRole('button', { name: 'Conta' }))
  expect(screen.queryAllByText(/^Faixa /).length).toBe(0)
  expect(screen.queryAllByText('Faísca').length).toBe(0)
})

test('canonical badge: an own staff account without a child has no learner badge', () => {
  render(<UserMenu user={{ ...child, role: 'staff', activeProfile: undefined, kids: undefined }} />)
  fireEvent.click(screen.getByRole('button', { name: 'Conta' }))
  expect(screen.queryAllByText('Faísca').length).toBe(0)
  expect(screen.queryByText('Posto indisponível') === null).toBe(true)
})
