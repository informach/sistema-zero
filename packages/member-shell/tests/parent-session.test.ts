import { describe, expect, test } from 'bun:test'
import {
  documentMatchesParentSession,
  parentSessionOf,
  readParentSession,
} from '../src/lib/parent-session'
import type { SessionUser } from '../src/lib/types'

const userId = '22222222-aaaa-4222-8222-222222222222'
const kidsSid = '33333333-aaaa-4333-8333-333333333333'
const regularSid = '66666666-aaaa-4666-8666-666666666666'
const base: SessionUser = {
  id: userId,
  email: 'adulto@example.invalid',
  firstName: 'Pessoa',
  lastName: 'Teste',
  role: 'customer',
  status: 'active',
}
const regular: SessionUser = { ...base, regularSessionId: regularSid }
// A claim adulta antiga do Kids (`kids.parent`) saiu no corte da área dos pais (camada 3): só
// aparece aqui para provar que não porta mais o responsável.
const legacyKidsParent = {
  ...base,
  kids: { kind: 'parent', sessionId: kidsSid, authenticatedAt: 1_800_000_000 },
} as unknown as SessionUser

function withDocument(sid: string | null) {
  return new Request('https://familia.test/api/familia/learners', {
    headers: sid ? { 'x-sz-session': sid } : {},
  })
}

describe('sessão do responsável no BFF (só a regular do Família)', () => {
  test('a sessão regular do Família porta o responsável com o sid verificado', () => {
    expect(parentSessionOf(regular)).toEqual({
      userId,
      sessionId: regularSid,
      carrier: 'regular',
    })
  })

  test('a claim adulta antiga do Kids não porta mais o responsável', () => {
    expect(parentSessionOf(legacyKidsParent)).toBeNull()
    expect(readParentSession(legacyKidsParent)).toEqual({ ok: false, reason: 'forbidden' })
  })

  test('perfil, aluno, suporte, conta inativa e sessão sem sid nunca portam', () => {
    const denied: SessionUser[] = [
      { ...regular, activeProfile: { accountId: userId } },
      {
        ...base,
        activeProfile: { accountId: userId },
        kids: { kind: 'student', sessionId: kidsSid },
      } as SessionUser,
      { ...regular, act: { sub: userId, mode: 'readonly' } } as SessionUser,
      { ...regular, status: 'suspended' },
      base,
      null as unknown as SessionUser,
    ]
    for (const user of denied) expect(parentSessionOf(user)).toBeNull()
  })

  test('Kids e sid regular juntos é mistura: recusado', () => {
    expect(parentSessionOf({ ...legacyKidsParent, regularSessionId: regularSid })).toBeNull()
  })

  test('ids que não são UUID: entrar de novo, não "sem permissão"', () => {
    expect(readParentSession({ ...regular, id: 'torto' })).toEqual({
      ok: false,
      reason: 'unauthorized',
    })
    expect(readParentSession({ ...base, regularSessionId: 'torto' })).toEqual({
      ok: false,
      reason: 'forbidden',
    })
    expect(readParentSession(base)).toEqual({ ok: false, reason: 'forbidden' })
  })

  test('o documento precisa provar a mesma família de sessão', () => {
    const parent = parentSessionOf(regular)
    if (!parent) throw new Error('esperava o responsável')
    expect(documentMatchesParentSession(withDocument(regularSid), parent)).toBe(true)
    expect(documentMatchesParentSession(withDocument(regularSid.toUpperCase()), parent)).toBe(true)
    expect(documentMatchesParentSession(withDocument(kidsSid), parent)).toBe(false)
    expect(documentMatchesParentSession(withDocument(null), parent)).toBe(false)
  })
})
