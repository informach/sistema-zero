import { afterEach, beforeEach, expect, test } from 'bun:test'
import {
  captureGuardianInvitation,
  readGuardianInvitation,
} from '@sistemazero/member-shell/lib/guardian-invitation-link'
import { render, screen, waitFor } from '@testing-library/react'
import { ContinuityEntry } from '../src/components/familia/continuity/continuity-entry'
import { continuityInvitation } from '../src/lib/continuity-invitation'
import { CONTINUITY_CLAIM_PATH, safeLoginNext } from '../src/lib/login-next'

const token = 'a'.repeat(64)
const happy = (window as unknown as { happyDOM?: { setURL(url: string): void } }).happyDOM
const previousHref = window.location.href
beforeEach(() => happy?.setURL('https://familia.example.invalid/continuidade'))
afterEach(() => {
  window.sessionStorage.clear()
  happy?.setURL(previousHref)
})

test('entrada captura somente o fragmento, remove-o da barra e volta ao destino sem segredo', async () => {
  window.history.replaceState(null, '', `/continuidade#convite=${token}`)
  render(<ContinuityEntry />)
  await waitFor(() =>
    expect(screen.queryByRole('link', { name: 'Continuar com minha conta' }) !== null).toBe(true),
  )
  expect(window.location.hash).toBe('')
  expect(continuityInvitation.read(window.sessionStorage)).toBe(token)
  const href = screen.getByRole('link', { name: 'Continuar com minha conta' }).getAttribute('href')
  expect(href).toBe(`/login?next=${encodeURIComponent(CONTINUITY_CLAIM_PATH)}`)
  expect(href).not.toContain(token)
  expect(safeLoginNext(`${CONTINUITY_CLAIM_PATH}?convite=${token}#convite=${token}`)).toBe(
    CONTINUITY_CLAIM_PATH,
  )
  expect(safeLoginNext(`//other.example${CONTINUITY_CLAIM_PATH}`)).toBeNull()
})

test('convite de guarda e continuidade ficam isolados, inclusive após fragmento inválido', () => {
  const store = window.sessionStorage
  captureGuardianInvitation(store, `#token=${'b'.repeat(43)}`, 100)
  expect(continuityInvitation.capture(store, `#convite=${token}`, 100)).toBe(token)
  expect(readGuardianInvitation(store, 101)).toBe('b'.repeat(43))
  expect(continuityInvitation.capture(store, `#convite=${token}&convite=${token}`, 101)).toBeNull()
  expect(continuityInvitation.read(store, 101)).toBeNull()
  expect(readGuardianInvitation(store, 101)).toBe('b'.repeat(43))
  expect(continuityInvitation.link('https://familia.example.invalid', token)).toBe(
    `https://familia.example.invalid/continuidade#convite=${token}`,
  )
})

test('o segredo vence em uma hora, não aceita relógio anterior nem restaura o convite pelo query', () => {
  const store = window.sessionStorage
  continuityInvitation.capture(store, `#convite=${token}`, 100)
  expect(continuityInvitation.read(store, 3_600_099)).toBe(token)
  expect(continuityInvitation.read(store, 3_600_100)).toBeNull()
  continuityInvitation.capture(store, `#convite=${token}`, 100)
  expect(continuityInvitation.read(store, 99)).toBeNull()
  expect(continuityInvitation.capture(store, `#token=${token}`, 100)).toBeNull()
})

test('um acesso sem fragmento nem segredo na aba oferece reabrir o convite', async () => {
  window.history.replaceState(null, '', '/continuidade?convite=ignorado')
  render(<ContinuityEntry />)
  await waitFor(() =>
    expect(screen.queryByText(/Não encontramos um convite válido nesta aba/) !== null).toBe(true),
  )
  expect(window.location.search).toBe('')
  expect(screen.queryByRole('link', { name: 'Continuar com minha conta' }) === null).toBe(true)
})
