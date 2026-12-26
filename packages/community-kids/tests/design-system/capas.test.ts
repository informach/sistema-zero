import { expect, test } from 'bun:test'
import { DESTAQUES } from '../../../ui/src/kids/regua'
import propostas from './capas.json'

test('altura e proporção das capas das sete propostas', () => {
  expect(DESTAQUES).toEqual(propostas)
})
