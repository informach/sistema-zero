import { expect, test } from 'bun:test'
import { anonymizeSelfOnly } from '../../src/domain/ports/ranking-self-only.port'

test('"só para mim": os colegas veem a posição e o XP sem nome, foto, divisão nem link; ela se vê', () => {
  const colega = {
    position: 3,
    weeklyXp: 545,
    isMe: false,
    firstName: 'Rafa',
    photoUrl: 'https://x/foto.png',
    division: 'ouro',
    profileId: 'p-1',
  }
  const anonimo: Record<string, unknown> = anonymizeSelfOnly(colega, true)
  expect(anonimo).toEqual({
    position: 3,
    weeklyXp: 545,
    isMe: false,
    firstName: null,
    photoUrl: null,
    division: null,
  })
  expect(anonymizeSelfOnly(colega, false)).toEqual(colega)
  const eu = { ...colega, isMe: true }
  expect(anonymizeSelfOnly(eu, true)).toEqual(eu)
})
