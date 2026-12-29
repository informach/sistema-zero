import { describe, expect, test } from 'bun:test'
import { escadinhaDaLiga } from '../src/lib/league-info'
import type { LeagueMeView } from '../src/lib/types'

const pessoa = (position: number, isMe = false): LeagueMeView['entries'][number] => ({
  position,
  weeklyXp: 400 - position * 10,
  isMe,
  firstName: isMe ? 'Davi' : `Colega${position}`,
})
const liga = (myPosition: number, promotionCount = 7, tier = 'bronze'): LeagueMeView => ({
  tier,
  weekKey: 'w:2026-12-07',
  promotionCount,
  relegationCount: 3,
  entries: Array.from({ length: 10 }, (_, index) => pessoa(index + 1, index + 1 === myPosition)),
  myPosition,
})
describe('a escadinha da liga', () => {
  test('quem está acima, você e quem está abaixo, com a linha de quem sobe depois', () => {
    expect(escadinhaDaLiga(liga(5))).toEqual([
      { kind: 'pessoa', position: 4, nome: 'Colega4', xp: 360, eu: false },
      { kind: 'pessoa', position: 5, nome: 'Davi (você)', xp: 350, eu: true },
      { kind: 'pessoa', position: 6, nome: 'Colega6', xp: 340, eu: false },
      { kind: 'sobem', ate: 7 },
    ])
  })

  test('a linha entra no meio quando o limite cai entre as linhas', () => {
    const degraus = escadinhaDaLiga(liga(4, 4, 'ouro'))
    expect(degraus.map((d) => (d.kind === 'sobem' ? 'linha' : d.position))).toEqual([
      3,
      4,
      'linha',
      5,
    ])
  })

  test('na liga mais alta, nada de linha; fora da lista, vazio', () => {
    expect(escadinhaDaLiga(liga(5, 7, 'diamante')).some((d) => d.kind === 'sobem')).toBe(false)
    expect(escadinhaDaLiga({ ...liga(5), entries: [] })).toEqual([])
  })
})
