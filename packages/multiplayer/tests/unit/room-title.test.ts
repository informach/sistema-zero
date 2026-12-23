import { expect, test } from 'bun:test'
import { roomTitleOf } from '../../src/infrastructure/origin/saved-project.resolver'

// MP-48: o nome do jogo que a sala guarda vem do projeto conferido, limpo como o Estúdio guarda.
test('o nome do jogo da sala: sem controle, espaços juntados, até 60; fora disso, nada', () => {
  expect(roomTitleOf('  Coleta\n na   floresta ')).toBe('Coleta na floresta')
  expect(roomTitleOf('x'.repeat(80))).toHaveLength(60)
  expect(roomTitleOf('   ')).toBeNull()
  expect(roomTitleOf(42)).toBeNull()
  expect(roomTitleOf(undefined)).toBeNull()
})
