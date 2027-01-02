import { expect, test } from 'bun:test'
import * as T from 'three'
import { RecursosDaPrancha } from '../src/prancha'
import { recortar } from '../src/recorte'

test('limita a reserva entre áreas e libera cada geometria uma vez', () => {
  const r = new RecursosDaPrancha()
  const liberados: string[] = []
  for (const id of ['a', 'b', 'c']) {
    const geo = new T.BufferGeometry()
    geo.addEventListener('dispose', () => liberados.push(id))
    r.modelos.set(id, { geo, altura: 1, bytes: 16 * 1024 * 1024 })
  }
  r.limitar()
  expect(liberados).toEqual(['a'])
  r.liberar()
  expect(liberados).toEqual(['a', 'b', 'c'])
  expect(r.modelos.size).toBe(0)
})
test('recorte preserva a projeção, restaura a cena e recusa a interseção com a câmera', () => {
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 100)
  const projecao = camera.projectionMatrix.clone()
  const cena = new T.Scene()
  const objeto = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial())
  objeto.position.set(4, 0, -10)
  cena.add(objeto)
  cena.updateMatrixWorld()
  let ativo = false
  const renderer = {
    domElement: { width: 500, height: 500 },
    setScissor() {},
    setScissorTest(v: boolean) {
      ativo = v
    },
    render() {
      expect(ativo).toBe(true)
      expect(objeto.visible).toBe(false)
      expect(camera.projectionMatrix.equals(projecao)).toBe(true)
    },
  } as unknown as T.WebGLRenderer
  const caixa = new T.Box3(new T.Vector3(-1, -1, -11), new T.Vector3(1, 1, -9))
  expect(recortar(renderer, cena, camera, caixa.clone(), [objeto])).toBe(true)
  expect(objeto.visible).toBe(true)
  expect(ativo).toBe(false)
  caixa.max.z = 0
  expect(recortar(renderer, cena, camera, caixa, [objeto])).toBe(false)
  objeto.geometry.dispose()
  objeto.material.dispose()
})

test('a reserva da sessão troca a geometria e a pose sem carregar a transformação anterior', () => {
  const r = new RecursosDaPrancha()
  const a = new T.BoxGeometry(),
    b = new T.SphereGeometry()
  const pose = new T.Matrix4().makeTranslation(5, 1, 2)
  const m = r.instancia(0, a, pose.toArray())
  r.cena.add(m)
  r.cena.updateMatrixWorld()
  r.cena.clear()
  const novo = r.instancia(0, b, new T.Matrix4().toArray())
  r.cena.add(novo)
  r.cena.updateMatrixWorld()
  expect(novo).toBe(m)
  expect(novo.geometry).toBe(b)
  expect(novo.matrixWorld.equals(new T.Matrix4())).toBe(true)
  r.cena.clear()
  r.liberar()
  expect(r.instancia(0, a, pose.toArray())).not.toBe(m)
  a.dispose()
  b.dispose()
})
