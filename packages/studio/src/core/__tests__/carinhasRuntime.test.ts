import { expect, test } from 'bun:test'
import { Group, Mesh, MeshBasicMaterial, Texture } from 'three'
import { gameTwoDRuntime } from '../../official-extensions/game-2d/runtime'
import { carinhasRuntime } from '../carinhasRuntime'
import { buildProAssetBundle } from '../proAssets'
import type { ProjectAsset } from '../projectAssets'

const item: ProjectAsset = {
  id: 'mel',
  name: 'mel',
  kind: 'image',
  source: 'library',
  libOrigin: 'pinta',
  libId: 'personal:mel',
  dataUrl:
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jH1QAAAAASUVORK5CYII=',
  sprite: { frameW: 32, frameH: 24, faceRows: 2, animations: [] },
}
test('projeto nativo e convertido entregam a mesma API mesmo sem o Cena Viva', async () => {
  for (const legacyRuntime of [false, true]) {
    const bundle = await buildProAssetBundle([item], undefined, { legacyRuntime })
    const module = new TextDecoder().decode(bundle.files.get('public/studio-assets/carinhas.js'))
    const api = Function(module.replace('export default', 'return'))()
    expect(api.quadro(bundle.manifest.assets[0], { width: 64, height: 240 }, 'triste', 3)).toEqual({
      sx: 32,
      sy: 120,
      sw: 32,
      sh: 24,
    })
    expect(api.quadro(item, { width: 64, height: 48 }, 'triste', 3)).toBeNull()
    if (legacyRuntime) {
      const w = Function(
        'window',
        `${new TextDecoder().decode(bundle.files.get('public/sz-assets.js'))};return window`,
      )({})
      expect(
        w.SZCarinhas.quadro(w.__SZGAME_ASSET_META.mel, { width: 64, height: 240 }, 'bravo', 0).sy,
      ).toBe(144)
    }
  }
})
test('expressões independentes em clones do mesmo GLB e restauração do material', () => {
  const api = Function(`return ${carinhasRuntime}`)()
  const raiz = new Group()
  expect(api.modelo(raiz, 'feliz')).toBe(false)
  const rosto = new Mesh(undefined, new MeshBasicMaterial({ map: new Texture() }))
  rosto.userData.szCarinha = 1
  raiz.add(rosto)
  const copia = raiz.clone(),
    original = rosto.material
  expect(api.modelo(raiz, 'feliz')).toBe(true)
  api.modelo(copia, 'surpreso')
  expect(rosto.material.map?.offset.x).toBe(0.2)
  expect((copia.children[0] as typeof rosto).material.map?.offset.x).toBe(0.8)
  api.modelo(raiz, 'normal')
  expect(rosto.material.map?.offset.x).toBe(0)
  api.liberar(raiz)
  api.liberar(copia)
  expect(rosto.material).toBe(original)
})
test('Jogo 2D recorta a pose da expressão para sprites parados e animados', async () => {
  const bundle = await buildProAssetBundle([item], undefined, { legacyRuntime: true })
  const w = Function(
    'window',
    `${new TextDecoder().decode(bundle.files.get('public/sz-assets.js'))};return window`,
  )({ addEventListener() {}, performance: { now: () => 0 } })
  class MockImage {
    naturalWidth = 64
    naturalHeight = 240
  }
  Function('window', 'requestAnimationFrame', 'Image', gameTwoDRuntime)(w, () => 0, MockImage)
  const api = w.SZGame2D
  const sprite = api.createSprite({ x: 0, y: 0, w: 60, h: 60, image: 'mel' })
  sprite.image.loaded = true
  sprite.carinha = 'triste'
  const frames: number[][] = []
  const ctx = {
    globalAlpha: 1,
    save() {},
    restore() {},
    translate() {},
    scale() {},
    rotate() {},
    drawImage(_img: unknown, ...args: number[]) {
      frames.push(args.slice(0, 4))
    },
  }
  api.drawSprite(ctx, sprite)
  const sheet = api.loadSpriteSheet('mel', 32, 24)
  sheet.image.loaded = true
  api.setAnimation(sprite, sheet, 3, 3, 8)
  sprite.carinha = 'feliz'
  api.drawSprite(ctx, sprite)
  expect(frames).toEqual([
    [0, 96, 32, 24],
    [32, 72, 32, 24],
  ])
})
