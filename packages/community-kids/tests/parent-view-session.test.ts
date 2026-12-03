import { describe, expect, test } from 'bun:test'
import { canViewParentArea, isParentSupportView } from '../src/lib/parent-view-session'

const parent = { kids: { kind: 'parent', sessionId: 'session', authenticatedAt: 1 } } as const
const support = { act: { sub: 'operator', mode: 'readonly' } } as const
const profile = { accountId: 'account', name: 'Criador' }
const student = {
  kids: { kind: 'student', sessionId: 'session', deviceId: 'device', grantId: 'grant' },
  activeProfile: profile,
} as const

describe('leitura da área dos pais', () => {
  test('o responsável continua entrando com sua sessão real', () => {
    expect(canViewParentArea(parent)).toBe(true)
    expect(isParentSupportView(parent)).toBe(false)
  })
  test('suporte da conta em leitura entra sem criar ou selecionar um perfil de criança', () => {
    expect(canViewParentArea(support)).toBe(true)
    expect(isParentSupportView(support)).toBe(true)
  })
  test('sessão ausente e conta antiga comum continuam sem acesso', () => {
    expect(canViewParentArea(null)).toBe(false)
    expect(canViewParentArea({})).toBe(false)
  })
  test('o perfil da criança e seu suporte ficam na área da criança', () => {
    expect(canViewParentArea(student)).toBe(false)
    expect(canViewParentArea({ ...support, activeProfile: profile })).toBe(false)
    expect(canViewParentArea({ ...student, act: support.act })).toBe(false)
  })
  test('a visualização de suporte dos pais exige leitura e contexto da conta', () => {
    expect(canViewParentArea({ act: { sub: 'operator', mode: 'write' } })).toBe(false)
    expect(canViewParentArea({ ...parent, act: support.act })).toBe(false)
    expect(canViewParentArea({ ...parent, activeProfile: profile })).toBe(false)
  })
})
