import { expect, test } from 'bun:test'
import {
  Frustum,
  Matrix4,
  Mesh,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Vector3,
} from 'three'
import { limitarFaixas } from '../src/aventura/apresentacao/faixas'

test('o recorte conserva os pontos visíveis nas duas cristas e restaura o intervalo original', () => {
  const g = new PlaneGeometry(160, 160, 64, 64).rotateX(-Math.PI / 2)
  g.setDrawRange(6, g.index.count - 12)
  const m = new Mesh(g)
  m.position.z = -700
  m.updateMatrixWorld()
  limitarFaixas(m, 0.114)
  const p = new Vector3()
  for (const cam of [
    new PerspectiveCamera(48, 1.6, 0.1, 200),
    new OrthographicCamera(-16, 16, 10, -10, 0.1, 200),
  ]) {
    for (const z of [-750, -700, -650, -300]) {
      cam.position.set(0, 16, z + 12)
      cam.lookAt(0, 0, z)
      cam.updateMatrixWorld()
      const f = new Frustum().setFromProjectionMatrix(
        new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
      )
      m.onBeforeRender(null, null, cam)
      const { start, count } = g.drawRange
      expect(count).toBeLessThan(g.index.count - 12)
      if (z === -300) expect(count).toBe(0)
      else expect(count).toBeGreaterThan(0)
      let perdas = 0
      for (let i = 6; i < g.index.count - 6; i++) {
        if (i >= start && i < start + count) continue
        p.fromBufferAttribute(g.attributes.position, g.index.getX(i)).applyMatrix4(m.matrixWorld)
        for (const y of [-0.114, 0.114]) {
          p.y = y
          if (f.containsPoint(p)) perdas++
        }
      }
      expect(perdas).toBe(0)
      m.onAfterRender()
      expect(g.drawRange).toEqual({ start: 6, count: g.index.count - 12 })
    }
  }
  g.dispose()
  m.material.dispose()
})

import { InstancedMesh, SphereGeometry } from 'three'
import { prepararNuvens } from '../src/aventura/apresentacao/nuvens'

test('o lote de nuvens recupera as matrizes originais após meia volta e não reenvia uma vista idêntica', () => {
  const m = new InstancedMesh(new SphereGeometry(1), undefined, 2)
  const cam = new PerspectiveCamera(60, 1, 0.1, 300)
  m.setMatrixAt(0, new Matrix4().makeTranslation(0, 0, 100))
  m.setMatrixAt(1, new Matrix4().makeTranslation(0, 0, -100))
  const filtrar = prepararNuvens(m)
  for (const giro of [0, Math.PI, 0]) {
    cam.rotation.y = giro
    cam.updateMatrixWorld()
    filtrar(cam)
    expect(m.count).toBe(1)
    expect(m.instanceMatrix.array[14]).toBe(giro ? 100 : -100)
    const versao = m.instanceMatrix.version
    filtrar(cam)
    expect(m.instanceMatrix.version).toBe(versao)
  }
  m.geometry.dispose()
  m.material.dispose()
  m.dispose()
})
