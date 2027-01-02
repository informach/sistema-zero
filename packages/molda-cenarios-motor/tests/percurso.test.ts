import { expect, test } from 'bun:test'
import { percurso } from '../src/percurso'

test('a cápsula respeita o obstáculo do jardim, pode contornar e encerra com o ensaio', async () => {
  const ctrl = new AbortController()
  const passo = await percurso({ x: 572, z: -330 }, 2, [[572, -330, 2, 2, 0, 0, 2, 3]], ctrl.signal)
  for (let i = 0; i < 160; i++) passo(0, -1)
  expect(passo(0, 0).z).toBeGreaterThan(-329)
  for (let i = 0; i < 40; i++) passo(1, 0)
  for (let i = 0; i < 70; i++) passo(0, -1)
  expect(passo(0, 0).z).toBeLessThan(-331)
  ctrl.abort()
  expect(() => passo(1, 0)).toThrow()
})
