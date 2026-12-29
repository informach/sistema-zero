import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readPintaRegionImageWorld } from '@sistemazero/core/studio/pinta-region-image-world'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { pngWorld } from '../../studio/src/official-extensions/map-2d/__tests__/regionFixture'
import { remixProject } from '../src/server/studio-remix-art'

const bytes = (url: string) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
for (const fixture of ['v1', 'regioes-v1', 'campo-v1']) {
  test(`Molda ${fixture} substitui os modelos, refaz o inventário e mantém a cena válida`, async () => {
    const assets = await Bun.file(
      new URL(`../../studio/src/testing/contracts/molda-scene3d-${fixture}.json`, import.meta.url),
    ).json()
    const project = await prepareEditableStudioProject({
      ...createBlankProjectSnapshot('jogo', 'Jogo'),
      assets,
    })
    if (!project) throw Error('projeto')
    const before = JSON.stringify(project)
    expect((await remixProject(project, true)).project).toBe(project)
    const remix = await remixProject(project, false)
    expect(remix.replaced).toBe(true)
    const copy = remix.project.assets!
    expect(copy.map((a) => a.id)).toEqual(project.assets!.map((a) => a.id))
    const json = JSON.stringify(copy)
    for (const a of project.assets!)
      if (a.kind === 'scene3d' || a.kind === 'model3d') expect(json.includes(a.dataUrl)).toBe(false)
    const env = JSON.parse(bytes(copy.find((a) => a.kind === 'scene3d')!.dataUrl).toString())
    expect(
      env.cena.arquivos
        .filter((a: { mime: string }) => a.mime === 'model/gltf-binary')
        .every((a: { triangulos: number }) => a.triangulos === 12),
    ).toBe(true)
    expect(copy.every((a) => !a.libId)).toBe(true)
    expect(JSON.stringify(project)).toBe(before)
    expect(await prepareEditableStudioProject(remix.project)).toBeTruthy()
  })
}
test('Pinta recompõe a capa e mapas ligados com outras imagens, preservando a física e a escala', async () => {
  const world = await pngWorld()
  const root = world.maps.get(world.rootId)!
  const asset = {
    id: 'mapa',
    name: 'mapa',
    kind: 'image',
    source: 'upload',
    width: root.width,
    height: root.height,
    dataUrl: `data:image/png;base64,${Buffer.from(root.png).toString('base64')}`,
    regional: {
      sourceId: world.rootId,
      sha256: createHash('sha256').update(root.png).digest('hex'),
      dataVersion: 5,
    },
  }
  const project = await prepareEditableStudioProject({
    ...createBlankProjectSnapshot('jogo', 'Jogo'),
    assets: [asset],
  })
  if (!project) throw Error('projeto')
  const { project: remix } = await remixProject(project, false)
  const copy = remix.assets![0]!
  expect(copy.dataUrl).not.toBe(asset.dataUrl)
  const rebuilt = readPintaRegionImageWorld(bytes(copy.dataUrl))
  expect([...rebuilt.maps.keys()]).toEqual([...world.maps.keys()])
  for (const [id, map] of rebuilt.maps) {
    const old = world.maps.get(id)!
    expect(map.data.scale).toBe(old.data.scale)
    expect(map.data.scene.layers).toEqual(old.data.scene.layers)
    expect(map.data.scene.sets).toEqual(old.data.scene.sets)
    expect(Buffer.from(map.png).equals(old.png)).toBe(false)
  }
  for (const key of world.images.keys()) expect(rebuilt.images.has(key)).toBe(false)
  expect(await prepareEditableStudioProject(remix)).toBeTruthy()
})

for (const projection of ['hexagonal', 'isometric'] as const) {
  test(`Pinta 6 mantém a projeção ${projection}`, async () => {
    const { projectedSceneMaterial } = await import(
      '../../studio/src/testing/pintaRegionalMaterialFixture'
    )
    const a = await projectedSceneMaterial(projection)
    const asset = { ...a, id: 'cenario', name: 'cenario', proPath: 'public/assets/cenario.png' }
    const project = await prepareEditableStudioProject({
      ...createBlankProjectSnapshot('projecao', 'Projeção'),
      assets: [asset],
    })
    if (!project) throw Error('projeto')
    const { project: remix } = await remixProject(project, false)
    const copy = remix.assets![0]!
    expect(copy.regional?.dataVersion).toBe(6)
    expect(copy.dataUrl).not.toBe(asset.dataUrl)
    expect(copy.regional?.sourceId).toBe(asset.regional.sourceId)
    expect(copy.libId).toBeUndefined()
  })
}

for (const kind of ['classic', 'pro'] as const) {
  test(`Python ${kind} mantém o caminho do cenário e substitui suas ilustrações`, async () => {
    const { regionalSceneMaterial } = await import(
      '../../studio/src/testing/pintaRegionalMaterialFixture'
    )
    const { pythonEnvironmentFixture } = await import(
      '../../studio/src/state/fixtures/pythonEnvironment'
    )
    const { project } = await pythonEnvironmentFixture(kind)
    const asset = { ...(await regionalSceneMaterial()), proPath: 'images/vila.png' }
    const input = await prepareEditableStudioProject({ ...project, assets: [asset] })
    if (!input) throw Error('projeto')
    const { project: remix } = await remixProject(input, false)
    expect(remix.assets![0]!.dataUrl).not.toBe(asset.dataUrl)
    expect(remix.assets![0]!.proPath).toBe(asset.proPath)
    expect(remix.programmingLanguage).toBe('python')
  })
}
