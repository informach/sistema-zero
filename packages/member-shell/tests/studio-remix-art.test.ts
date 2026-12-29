import { expect, test } from 'bun:test'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import sharp from 'sharp'
import { remixProject } from '../src/server/studio-remix-art'

test('remix preserva código, nomes e dimensões, substitui imagem e modelo, sem tocar no original', async () => {
  const image =
    'data:image/png;base64,' +
    (
      await sharp({ create: { width: 64, height: 32, channels: 4, background: '#dd0000' } })
        .png()
        .toBuffer()
    ).toString('base64')
  const glb =
    'data:model/gltf-binary;base64,' +
    Buffer.from('glTF\x02\x00\x00\x00original').toString('base64')
  const snapshot = createBlankProjectSnapshot('recursos', 'Voo')
  snapshot.files['script.js'] = `const pontos = 100; const arte = "${image}";`
  const project = await prepareEditableStudioProject({
    ...snapshot,
    mode: 'code',
    assets: [
      {
        id: 'ave',
        name: 'ave',
        kind: 'image',
        source: 'library',
        libId: 'privado',
        libOrigin: 'pinta',
        dataUrl: image,
        width: 64,
        height: 32,
      },
      {
        id: 'torre',
        name: 'torre',
        source: 'upload',
        kind: 'model3d',
        originalFileName: 'torre.glb',
        dataUrl: glb,
      },
    ],
  })
  if (!project) throw new Error('projeto')
  const before = JSON.stringify(project)
  const own = await remixProject(project, true)
  expect(own.project).toBe(project)
  expect(own.replaced).toBe(false)
  const copy = await remixProject(project, false)
  expect(copy.replaced).toBe(true)
  const json = JSON.stringify(copy.project)
  expect(json).not.toContain(glb)
  expect(json).not.toContain(image)
  expect(json).not.toContain('privado')
  expect(json).toContain('const pontos = 100')
  const [rectangle, cube] = copy.project.assets!
  expect(rectangle).toMatchObject({ name: 'ave', width: 64, height: 32 })
  const metadata = await sharp(Buffer.from(rectangle!.dataUrl.split(',')[1]!, 'base64')).metadata()
  expect([metadata.width, metadata.height]).toEqual([64, 32])
  expect(cube).toMatchObject({ name: 'torre', originalFileName: 'torre.glb' })
  const bytes = Buffer.from(cube!.dataUrl.split(',')[1]!, 'base64')
  expect(bytes.readUInt32LE(8)).toBe(bytes.length)
  const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString())
  expect(doc.accessors.map((a: { count: number }) => a.count)).toEqual([8, 36])
  expect(JSON.stringify(project)).toBe(before)
})
