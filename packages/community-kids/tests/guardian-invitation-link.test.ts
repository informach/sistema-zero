import { expect, test } from 'bun:test'
import { randomBytes } from 'node:crypto'
import {
  captureGuardianInvitation,
  forgetGuardianInvitation,
  guardianInvitationLink,
  readGuardianInvitation,
} from '../src/lib/guardian-invitation-link'

function store() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    removeItem: (key: string) => {
      values.delete(key)
    },
    values,
  }
}
const token = randomBytes(32).toString('base64url')
test('convite só aparece no fragmento, não no caminho ou query da URL', () => {
  const url = new URL(guardianInvitationLink('https://kids.test', token))
  expect(url.pathname).toBe('/convite/responsavel')
  expect(url.search).toBe('')
  expect(url.hash).toBe(`#token=${token}`)
})
test('convite permanece apenas na sessão da aba e vence sem renovar na leitura', () => {
  const storage = store()
  expect(captureGuardianInvitation(storage, `#token=${token}`, 1000)).toBe(token)
  expect(captureGuardianInvitation(storage, '', 2000)).toBe(token)
  expect(readGuardianInvitation(storage, 3601000)).toBeNull()
  expect(storage.values.size).toBe(0)
})
test('novo fragmento inválido não reutiliza convite antigo e conclusão retira o segredo', () => {
  const storage = store()
  captureGuardianInvitation(storage, `#token=${token}`, 1000)
  expect(captureGuardianInvitation(storage, '#token=invalid', 1001)).toBeNull()
  expect(readGuardianInvitation(storage, 1001)).toBeNull()
  captureGuardianInvitation(storage, `#token=${token}`, 1002)
  forgetGuardianInvitation(storage)
  expect(readGuardianInvitation(storage, 1003)).toBeNull()
})
test('convite rejeita dados de sessão corrompidos, chaves extras e relógio anterior', () => {
  const storage = store()
  captureGuardianInvitation(storage, `#token=${token}`, 1000)
  expect(readGuardianInvitation(storage, 999)).toBeNull()
  expect(captureGuardianInvitation(storage, `#token=${token}&actor=admin`, 1001)).toBeNull()
  storage.values.set('sz:guardian-invitation:v1', '{')
  expect(readGuardianInvitation(storage, 1002)).toBeNull()
})
