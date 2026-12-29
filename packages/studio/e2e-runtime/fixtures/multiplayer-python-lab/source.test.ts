import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import {
  labPgzeroSource,
  labPygameSource,
  labRaylib2dSource,
  labRaylib3dSource,
  labTurtleSource,
} from './sourceSpec'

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

test('o main.py do Raylib 2D e do 3D da bancada são os gerados das fixtures oficiais', () => {
  const stored = JSON.parse(readFileSync(new URL('./source.json', import.meta.url), 'utf8'))
  expect(stored.raylib2d).toBe(labRaylib2dSource())
  expect(stored.raylib3d).toBe(labRaylib3dSource())
})
