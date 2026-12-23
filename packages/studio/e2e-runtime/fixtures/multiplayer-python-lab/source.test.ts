import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { labPgzeroSource, labPygameSource, labTurtleSource } from './sourceSpec'

test('o main.py da bancada do laboratório é o gerado da fixture oficial do Turtle', () => {
  const stored = JSON.parse(readFileSync(new URL('./source.json', import.meta.url), 'utf8'))
  expect(stored['main.py']).toBe(labTurtleSource())
})

test('o main.py do Pygame Zero da bancada é o gerado da fixture oficial das naves', () => {
  const stored = JSON.parse(readFileSync(new URL('./source.json', import.meta.url), 'utf8'))
  expect(stored.pgzero).toBe(labPgzeroSource())
})

test('o main.py do pygame-ce da bancada é o gerado da fixture oficial das naves', () => {
  const stored = JSON.parse(readFileSync(new URL('./source.json', import.meta.url), 'utf8'))
  expect(stored.pygame).toBe(labPygameSource())
})
