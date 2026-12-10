import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { labTurtleSource } from './sourceSpec'

test('o main.py da bancada do laboratório é o gerado da fixture oficial do Turtle', () => {
  const stored = JSON.parse(readFileSync(new URL('./source.json', import.meta.url), 'utf8'))
  expect(stored['main.py']).toBe(labTurtleSource())
})
