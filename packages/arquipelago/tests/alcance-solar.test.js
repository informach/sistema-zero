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
