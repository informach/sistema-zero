import { expect, test } from 'bun:test'
import { OrthographicCamera, Vector3 } from 'three'
import { SceneTurntableTable } from './SceneTurntableTable'
import {
  SCENE_TURNTABLE_STOPS,
  turntableDirection,
  turntableGroundAxes,
  turntableTable,
  ViewportCamera,
} from './viewportCamera'

const project = (camera: OrthographicCamera, point: [number, number, number]) => {
  camera.updateMatrixWorld(true)
  return new Vector3(...point).project(camera)
}

test('as quatro paradas: a mesma diagonal de cima, de 90 em 90 graus em volta da mesa', () => {
  const unit = 1 / Math.sqrt(3)
  expect(turntableDirection(0)).toEqual([unit, unit, unit])
  expect(turntableDirection(1)).toEqual([unit, unit, -unit])
  expect(turntableDirection(2)).toEqual([-unit, unit, -unit])
  expect(turntableDirection(3)).toEqual([-unit, unit, unit])
  for (const stop of SCENE_TURNTABLE_STOPS) {
    const [x, y, z] = turntableDirection(stop)
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 12)
    expect(y).toBeCloseTo(unit, 12)
  }
})

test('a câmera da parada é ortográfica, olha o meio da mesa e enquadra a mesa inteira', () => {
  const table = turntableTable({ min: [-1, 0, -1], max: [1, 2, 1] })
  for (const stop of SCENE_TURNTABLE_STOPS) {
    const rig = new ViewportCamera('orthographic')
    rig.aspect = 1.4
    rig.setTurntableStop(stop, table.bounds)
    expect(rig.camera).toBeInstanceOf(OrthographicCamera)
    const outward = rig.camera.position.clone().sub(rig.target).normalize()
    expect(outward.distanceTo(new Vector3(...turntableDirection(stop)))).toBeLessThan(1e-9)
    const camera = rig.camera as OrthographicCamera
    for (const x of [table.bounds.min[0], table.bounds.max[0]])
      for (const y of [table.bounds.min[1], table.bounds.max[1]])
        for (const z of [table.bounds.min[2], table.bounds.max[2]]) {
          const point = project(camera, [x, y, z])
          expect(Math.abs(point.x)).toBeLessThanOrEqual(1)
          expect(Math.abs(point.y)).toBeLessThanOrEqual(1)
        }
  }
})

test('as setas andam a partir de quem olha: direita vai para a direita, trás sobe na tela', () => {
  for (const stop of SCENE_TURNTABLE_STOPS) {
    const rig = new ViewportCamera('orthographic')
    rig.setTurntableStop(stop, turntableTable(null).bounds)
    const camera = rig.camera as OrthographicCamera
    const { right, away } = turntableGroundAxes(stop)
    // Só eixos do chão, um bloco por vez.
    expect(right[1]).toBe(0)
    expect(away[1]).toBe(0)
    expect(Math.abs(right[0]) + Math.abs(right[2])).toBe(1)
    expect(Math.abs(away[0]) + Math.abs(away[2])).toBe(1)
    const origin = project(camera, [0, 0, 0])
    const toRight = project(camera, right)
    const toAway = project(camera, away)
    expect(toRight.x - origin.x).toBeGreaterThan(0)
    expect(toAway.y - origin.y).toBeGreaterThan(0)
    // Para trás é mais longe de quem olha (mais fundo na tela).
    expect(toAway.z).toBeGreaterThan(origin.z)
  }
})

test('girar a mesa troca o lado que a seta da direita empurra', () => {
  expect(turntableGroundAxes(0).right).toEqual([1, 0, 0])
  expect(turntableGroundAxes(1).right).toEqual([0, 0, -1])
  expect(turntableGroundAxes(2).right).toEqual([-1, 0, 0])
  expect(turntableGroundAxes(3).right).toEqual([0, 0, 1])
})

test('a mesa começa com 5 casas de lado e cresce de casa em casa com a criação', () => {
  expect(turntableTable(null).half).toBe(5)
  expect(turntableTable({ min: [-1, 0, -1], max: [1, 2, 1] }).half).toBe(5)
  expect(turntableTable({ min: [-1, 0, -1], max: [4, 2, 1] }).half).toBe(5)
  expect(turntableTable({ min: [-1, 0, -1], max: [4.5, 2, 1] }).half).toBe(7)
  expect(turntableTable({ min: [-9, 0, -1], max: [1, 2, 1] }).half).toBe(11)
  // A torre alta entra no enquadramento.
  expect(turntableTable({ min: [-1, 0, -1], max: [1, 12, 1] }).bounds.max[1]).toBe(12)
})

test('a mesa e a bandeirinha: o canto fixo e nada fora da mesa', () => {
  const table = new SceneTurntableTable()
  expect(table.root.visible).toBe(false)
  table.update(5)
  expect(table.root.visible).toBe(true)
  expect(table.flag?.position.toArray()).toEqual([5, 0, 5])
  table.update(7)
  expect(table.flag?.position.toArray()).toEqual([7, 0, 7])
  table.update(null)
  expect(table.root.visible).toBe(false)
  expect(table.flag).toBe(null)
  table.dispose()
})

test('a mesa quadriculada acompanha as casas e libera a textura ao voltar à Faísca', () => {
  const table = new SceneTurntableTable()
  table.update(5, true)
  const slab = table.root.getObjectByName('molda-turntable-slab') as import('three').Mesh<
    import('three').BoxGeometry,
    import('three').MeshBasicMaterial[]
  >
  const map = slab.material[2]?.map
  expect(map?.repeat.toArray()).toEqual([2.5, 2.5])
  expect(table.flag).toBeNull()
  let released = 0
  map?.addEventListener('dispose', () => {
    released++
  })
  table.update(5, true)
  expect(released).toBe(0)
  table.update(5)
  expect(released).toBe(1)
  expect(table.flag?.position.toArray()).toEqual([5, 0, 5])
  table.dispose()
})
