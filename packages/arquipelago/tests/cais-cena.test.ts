import { expect, test } from 'bun:test'
import * as T from 'three'
import type { Solido } from '../src/aventura/contratos'
import { objetosDaIlha } from '../src/aventura/ilhas/objetos'
import { montarCorrespondencia } from '../src/aventura/missoes/correspondencia/cena'
import { oficinas } from '../src/aventura/missoes/correspondencia/locais'

test('o lote colorido conserva cada placa e a seleção pelo raio original', () => {
  const scene = new T.Scene()
  const land = () => 3
  const solid = (() => undefined) as unknown as Solido
  const caixa = new T.BoxGeometry()
  const acervo = Object.fromEntries(
    ['box', 'boat'].map((nome) => [nome, { frames: [caixa], d: [1, 1, 1] }]),
  )
  const arte = objetosDaIlha(
    scene,
    acervo as Parameters<typeof objetosDaIlha>[1],
    land,
    solid,
    0,
    () => 0,
    () => 0,
  )
  const jogo = montarCorrespondencia(scene, land, solid, arte)
  const { x, z } = oficinas.cais.placas[0]
  jogo.atualizar({ x, z }, 0, true)
  scene.updateMatrixWorld(true)
  const ray = new T.Raycaster(new T.Vector3(x, land() + 1.38, z + 2), new T.Vector3(0, 0, -1))
  expect(jogo.toque(ray, { x, z })).toEqual({ oficina: 'cais', indice: 0 })
  expect(jogo.toque(ray, { x: x + 7, z })).toBeUndefined()
  const lotes: T.InstancedMesh[] = []
  scene.traverse((o) => {
    if (o instanceof T.InstancedMesh && o.instanceColor) lotes.push(o)
  })
  expect(lotes).toHaveLength(1)
  expect(lotes[0]!.count).toBe(7)
  const cor = new T.Color()
  lotes[0]!.getColorAt(1, cor)
  expect(cor.getHexString()).toBe('164891')
  lotes[0]!.dispose()
  caixa.dispose()
})
