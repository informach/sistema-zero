import { expect, test } from 'bun:test'
import { compileCollisionMap } from './collision-map'

const box = (x: number, z = 0) => ({ center: [x, -0.5, z], halfExtents: [0.5, 0.5, 0.5] })
test('o mapa compila em chunks limitados com pose local e hash estável', async () => {
  const boxes = Array.from({ length: 33 }, (_, i) => box(i % 11, Math.floor(i / 11)))
  const a = await compileCollisionMap({ dimension: '3d', boxes, firstEntityId: 1000 })
  const b = await compileCollisionMap({
    dimension: '3d',
    boxes: [...boxes].reverse(),
    firstEntityId: 1000,
  })
  expect(a.ok).toBe(true)
  expect(b).toEqual(a)
  if (!a.ok) throw new Error('Mapa válido foi recusado.')
  expect(a.value.entities).toHaveLength(3)
  expect(a.value.assets).toHaveLength(1)
  expect(a.value.entities.map((e) => e.colliders.length)).toEqual([16, 16, 1])
  expect(a.value.initialState.map((e) => e.entityId)).toEqual([1000, 1001, 1002])
  const poses = a.value.entities.flatMap((e) => e.colliders.map((c) => c.position))
  expect(poses.some((p) => p.some((n) => n !== 0))).toBe(true)
  const changed = await compileCollisionMap({
    dimension: '3d',
    boxes: [...boxes, box(99)],
    firstEntityId: 1000,
  })
  if (!changed.ok) throw new Error('Mapa válido foi recusado.')
  expect(changed.value.geometryHash).not.toBe(a.value.geometryHash)
})
test('o compilador respeita 512 colisores e a reserva dos outros objetos', async () => {
  const boxes = Array.from({ length: 512 }, (_, i) => box(i))
  expect((await compileCollisionMap({ dimension: '3d', boxes, firstEntityId: 1000 })).ok).toBe(true)
  expect(
    await compileCollisionMap({ dimension: '3d', boxes, firstEntityId: 1000, colliderBudget: 511 }),
  ).toMatchObject({ ok: false, diagnostics: [{ code: 'RULES_BUDGET_EXCEEDED' }] })
  expect(
    (
      await compileCollisionMap({
        dimension: '3d',
        boxes: [...boxes, box(513)],
        firstEntityId: 1000,
      })
    ).ok,
  ).toBe(false)
})
test('não avalia getter e recusa forma, overflow, plano e número inválidos', async () => {
  let calls = 0
  const getter = {
    get dimension() {
      calls++
      return '3d'
    },
    boxes: [box(0)],
    firstEntityId: 1,
  }
  expect((await compileCollisionMap(getter)).ok).toBe(false)
  expect(calls).toBe(0)
  for (const input of [
    { dimension: '3d', boxes: [{ ...box(0), center: [NaN, 0, 0] }], firstEntityId: 1 },
    { dimension: '3d', boxes: [{ ...box(0), halfExtents: [1, -1, 1] }], firstEntityId: 1 },
    { dimension: '3d', boxes: [{ ...box(0), halfExtents: [1e-300, 1, 1] }], firstEntityId: 1 },
    { dimension: '2d', boxes: [box(0)], firstEntityId: 1 },
    {
      dimension: '3d',
      boxes: Array.from({ length: 17 }, (_, i) => box(i)),
      firstEntityId: 0xffffffff,
    },
    { dimension: '3d', boxes: [box(0)], firstEntityId: 1, extra: true },
  ])
    expect((await compileCollisionMap(input)).ok).toBe(false)
  const planar = await compileCollisionMap({
    dimension: '2d',
    boxes: [{ center: [0, 0, 0], halfExtents: [1, 1, 0] }],
    firstEntityId: 1,
  })
  expect(planar.ok).toBe(true)
})
