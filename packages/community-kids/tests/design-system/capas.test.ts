import { test } from 'bun:test'
import { deepStrictEqual } from 'node:assert'
import { ALTURA_DA_ARTE, DESTAQUES } from '../../../ui/src/kids/regua'
import propostas from './capas.json'
import celular from './capas-celular.json'

test('altura e proporção das capas das sete propostas', () => {
  deepStrictEqual(DESTAQUES, propostas)
})

test('altura da arte das capas no celular', () => {
  deepStrictEqual(ALTURA_DA_ARTE, celular)
})
