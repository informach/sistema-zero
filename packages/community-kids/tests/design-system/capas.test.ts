import { test } from 'bun:test'
import { deepStrictEqual } from 'node:assert'
import { DESTAQUES } from '../../../ui/src/kids/regua'
import propostas from './capas.json'

test('altura e proporção das capas das sete propostas', () => {
  deepStrictEqual(DESTAQUES, propostas)
})
