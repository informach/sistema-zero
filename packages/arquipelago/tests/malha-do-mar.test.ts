import { expect, test } from 'bun:test'
import { Frustum, Matrix4, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three'
import { AMPLITUDE_MAXIMA_DO_MAR, setoresDoMar } from '../src/aventura/malha-do-mar'

test('setores conservam cada triângulo molhado com sua posição, orientação e profundidade', () => {
  // Dimensões fora de múltiplos de 64 exercitam as últimas linhas e colunas.
  const plano = new PlaneGeometry(200, 360, 66, 131)
  plano.rotateX(-Math.PI / 2)
  const pos = plano.getAttribute('position')
  const fundo = Float32Array.from({ length: pos.count }, (_, j) =>
    pos.getX(j) ** 2 + pos.getZ(j) ** 2 < 25 ** 2 ? -2 : (j % 16) / 3,
  )
  const id = (x: number, y: number, z: number, d: number) => `${x},${y},${z},${d}`
  const original = (j: number) => id(pos.getX(j), pos.getY(j), pos.getZ(j), fundo[j]!)
  const esperado = new Set<string>()
  const indices = plano.index!.array
  for (let j = 0; j < indices.length; j += 3) {
    const a = indices[j]!,
      b = indices[j + 1]!,
      c = indices[j + 2]!
    if (Math.max(fundo[a]!, fundo[b]!, fundo[c]!) >= -1)
      esperado.add([original(a), original(b), original(c)].join('/'))
  }
  for (const setor of setoresDoMar(plano, fundo)) {
    if (!setor) continue
    const p = setor.getAttribute('position'),
      d = setor.getAttribute('fundo')
    const vertice = (j: number) => id(p.getX(j), p.getY(j), p.getZ(j), d.getX(j))
    const indicesDoSetor = setor.index!.array
    for (let j = 0; j < indicesDoSetor.length; j += 3) {
      const tri = [
        vertice(indicesDoSetor[j]!),
        vertice(indicesDoSetor[j + 1]!),
        vertice(indicesDoSetor[j + 2]!),
      ].join('/')
      expect(esperado.delete(tri)).toBeTrue()
    }
    const esfera = setor.boundingSphere!
    const ponto = new Vector3()
    let raio = 0
    for (let i = 0; i < p.count; i++)
      raio = Math.max(raio, ponto.fromBufferAttribute(p, i).distanceTo(esfera.center))
    expect(esfera.radius).toBeCloseTo(raio + AMPLITUDE_MAXIMA_DO_MAR, 7)
    setor.dispose()
  }
  expect(esperado.size).toBe(0)
  plano.dispose()
})

test('o enquadramento costeiro descarta setores sem reduzir a malha nos setores visíveis', () => {
  const plano = new PlaneGeometry(640, 1340, 256, 536)
  plano.rotateX(-Math.PI / 2)
  plano.translate(0, 0, -350)
  const cam = new PerspectiveCamera(48, 780 / 560, 0.1, 1500)
  cam.position.set(25, 8, 196)
  cam.lookAt(25, 1.4, 260)
  cam.updateMatrixWorld()
  const campo = new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
  )
  let enviados = 0
  for (const setor of setoresDoMar(plano, new Float32Array(plano.attributes.position!.count))) {
    if (!setor) continue
    if (campo.intersectsSphere(setor.boundingSphere!)) enviados += setor.index!.count
    setor.dispose()
  }
  expect(enviados).toBeGreaterThan(0)
  expect(enviados).toBeLessThan(plano.index!.count / 3)
  plano.dispose()
})
