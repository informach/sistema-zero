import { expect, test } from 'bun:test'
import {
  Bone,
  BufferGeometry,
  Group,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  Texture,
} from 'three'
import { liberarCena } from '../src/aventura/recursosDaCena'

test('o avatar preserva as peças ao perder WebGL e recria a textura de ossos sem duplicar descartes', () => {
  const grupo = new Group()
  const esqueleto = new Skeleton([new Bone()])
  const mapa = new Texture()
  const tecido = new MeshStandardMaterial({ map: mapa })
  const forma = new BufferGeometry()
  for (let i = 0; i < 2; i++) {
    const parte = new SkinnedMesh(forma, tecido)
    parte.bind(esqueleto)
    grupo.add(parte)
  }
  const removidos = []
  for (const recurso of [tecido, mapa, forma])
    recurso.addEventListener('dispose', () => removidos.push(recurso))
  for (let ciclo = 1; ciclo <= 2; ciclo++) {
    esqueleto.computeBoneTexture()
    let descartes = 0
    esqueleto.boneTexture.addEventListener('dispose', () => descartes++)
    liberarCena(grupo, {}, 'contexto-perdido')
    expect(descartes).toBe(1)
    expect(esqueleto.boneTexture).toBeNull()
    expect(grupo.children.length).toBe(2)
    for (const recurso of [tecido, mapa, forma])
      expect(removidos.filter((r) => r === recurso)).toHaveLength(ciclo)
  }
  // Ao sair, apenas o adaptador de avatar libera os seus recursos.
  esqueleto.computeBoneTexture()
  const exclusivo = new Skeleton([new Bone()])
  exclusivo.computeBoneTexture()
  const fonte = new SkinnedMesh()
  fonte.bind(exclusivo)
  liberarCena(grupo, {}, 'saida', [fonte])
  expect(exclusivo.boneTexture).toBeNull()
  expect(esqueleto.boneTexture).not.toBeNull()
  expect(removidos).toHaveLength(6)
  esqueleto.dispose()
})
