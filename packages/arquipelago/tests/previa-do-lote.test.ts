import { expect, test } from 'bun:test'
import * as T from 'three'
import { cameraDoLote } from '../src/aventura/cameraDoLote'
import { previaDoLote } from '../src/aventura/construcao/previa'
import { validacaoDoLote } from '../src/aventura/construcao/validar'

test('prévia conserva a geometria comum e descarta somente seus recursos uma vez por abertura', () => {
  const scene = new T.Scene()
  const comum = new T.BoxGeometry()
  const material = new T.MeshBasicMaterial()
  const { conflict, boxOf } = validacaoDoLote({})
  let compartilhados = 0,
    exclusivos = 0
  const liberar = () => {
    exclusivos++
  }
  comum.addEventListener('dispose', () => {
    compartilhados++
  })
  material.addEventListener('dispose', () => {
    compartilhados++
  })
  for (const editI of [0, 1, 0]) {
    const centroZ = editI ? -660 : 20
    const previa = previaDoLote({
      scene,
      editI,
      centroZ,
      lotX: 11,
      land: () => 3,
      cube(pai) {
        const o = new T.Mesh(comum, material)
        pai.add(o)
        return o
      },
      ray() {},
      caster: new T.Raycaster(),
      vista: cameraDoLote(),
      tamanho() {
        throw Error('Consulta inesperada')
      },
      $() {
        throw Error('Consulta inesperada')
      },
      invalidar() {},
      buildings: [],
      boxOf,
      conflict,
    })
    previa.layoutGrid.geometry.addEventListener('dispose', liberar)
    previa.layoutGrid.material.addEventListener('dispose', liberar)
    previa.ghost.material.addEventListener('dispose', liberar)
    expect(scene.children.length).toBe(2)
    previa.marcar({ x: 2, z: -3 })
    expect(previa.ghost.position.x).toBe(13)
    expect(previa.ghost.position.y).toBeCloseTo(3.3)
    expect(previa.ghost.position.z).toBe(centroZ - 3)
    previa.remover()
    previa.remover()
    expect(scene.children.length).toBe(0)
  }
  expect(exclusivos).toBe(9)
  expect(compartilhados).toBe(0)
})
