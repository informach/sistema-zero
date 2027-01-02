import { expect, test } from 'bun:test'
import { Frustum, Matrix4, OrthographicCamera, PerspectiveCamera, Sphere, Vector3 } from 'three'
import { solDaIlha, sombraNoCampo } from '../src/aventura/apresentacao/alcance-solar'

const giro = Math.sqrt(0.002)
function campo(cam) {
  cam.updateMatrixWorld()
  return new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
  )
}
test('a sombra de um objeto fora da tela ainda alcança o chão visível', () => {
  const cam = new OrthographicCamera(-4, 4, 4, -4, 0.1, 500)
  cam.position.set(0, 10, 0)
  cam.lookAt(0, 0, 0)
  const f = campo(cam)
  const s = new Sphere(solDaIlha.clone().multiplyScalar(0.4), 0.6)
  expect(f.intersectsSphere(s)).toBe(false)
  expect(sombraNoCampo(f, s, s.center.distanceTo(cam.position), 0.28, giro)).toBe(true)
  s.center.negate()
  expect(sombraNoCampo(f, s, s.center.distanceTo(cam.position), 0.28, giro)).toBe(false)
})
test('o limite conserva receptores ao caminhar e girar entre seleções', () => {
  const cam = new PerspectiveCamera(55, 0.55, 0.1, 480)
  let perdas = 0
  for (let i = 0; i < 24; i++) {
    cam.position.set(0, 2, 0)
    cam.rotation.set(-0.5, (i * Math.PI) / 12, 0, 'YXZ')
    const f = campo(cam)
    const origem = cam.position.clone()
    cam.position.x += 0.279
    cam.rotation.y += 0.044
    cam.updateMatrixWorld()
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        for (const z of [0.4, 0.96, 0.999])
          for (const t of [0.02, 0.2, 1.7]) {
            const ponto = new Vector3(x, y, z).unproject(cam)
            const centro = ponto.addScaledVector(solDaIlha, t)
            if (!sombraNoCampo(f, new Sphere(centro, 0.01), centro.distanceTo(origem), 0.28, giro))
              perdas++
          }
  }
  expect(perdas).toBe(0)
})

import { Box3 } from 'three'
import { alcanceNoCampo } from '../src/aventura/apresentacao/alcance-solar'

test('caixa escalada fora do campo não descarta a sombra que chega à tela', () => {
  const cam = new PerspectiveCamera(54, 0.55, 0.1, 500)
  const f = campo(cam)
  const caixa = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1))
  const m = new Matrix4().makeScale(0.1, 9, 0.5).setPosition(-8, 0, -10)
  const s = new Sphere(new Vector3(-8, 0, -10), 16)
  expect(f.intersectsSphere(s)).toBe(true)
  expect(alcanceNoCampo(f, s, 13, 0.28, giro, caixa, m)).toBe('fora')
  for (let i = 0; i < 36; i++) {
    const mat = new Matrix4().makeRotationY(i * 0.2).scale(new Vector3(5, 0.05, 1))
    const canto = caixa.max.clone().applyMatrix4(mat)
    for (const t of [0, 0.1, 0.5]) {
      const centro = new Vector3(0, 0, -10).sub(canto).addScaledVector(solDaIlha, t)
      mat.setPosition(centro)
      const resposta = alcanceNoCampo(
        f,
        new Sphere(centro, 6),
        centro.length(),
        0.28,
        giro,
        caixa,
        mat,
      )
      if (t === 0) expect(resposta).toBe('camera')
      else expect(resposta).not.toBe('fora')
    }
  }
})
