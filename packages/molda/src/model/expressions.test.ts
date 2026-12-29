import { expect, test } from 'bun:test'
import { encodeSceneGlb } from '../export/sceneGlb'
import { sceneToJson } from '../scene/documentJson'
import { buildSceneGeometry } from '../scene/geometry'
import { readSceneDocument } from '../scene/readDocument'
import { expectValidGlb } from '../testing/gltfValidation'
import { makeSceneGlbFixture } from '../testing/sceneGlbFixture'
import {
  attach,
  encodeSheet,
  facePatch,
  faceSize,
  faceSkin,
  readAttachment,
  sheetWidth,
} from './expressions'

function fixture() {
  const doc = makeSceneGlbFixture(1, 1, 2, 2)
  const geometry = doc.geometries[0]!
  const built = buildSceneGeometry(geometry)
  const anchor = attach(geometry, built, 0, [0.25, 0.5, 0.25])!
  const node = doc.nodes[0]!
  if (node.kind !== 'mesh') throw Error('mesh')
  const sheet = encodeSheet(new Uint8Array(sheetWidth * faceSize * 4).fill(255))
  node.expressionFace = { ...anchor, sheet }
  return { doc, geometry, anchor: node.expressionFace, built }
}
test('a carinha viaja no documento de aula e no GLB com um único rosto', async () => {
  const { doc } = fixture()
  const read = readSceneDocument(sceneToJson(doc))
  if (read.status !== 'valid') throw Error(JSON.stringify(read))
  expect(read.document.nodes).toEqual(doc.nodes)
  const out = encodeSceneGlb(read.document, { animatedPaint: true, allowLosses: true })
  await expectValidGlb(out.bytes)
  const json = JSON.parse(
    new TextDecoder().decode(
      out.bytes.subarray(
        20,
        20 + new DataView(out.bytes.buffer, out.bytes.byteOffset).getUint32(12, true),
      ),
    ),
  )
  expect(
    json.nodes.filter((n: { extras: { szCarinha?: number } }) => n.extras.szCarinha === 1),
  ).toHaveLength(1)
  expect(out.stats.textures).toBe(2)
  expect(out.stats.pixelBytes).toBe(16 + sheetWidth * faceSize * 4)
})
test('recorte, topologia, limites e influência dos ossos', () => {
  const { geometry, anchor, built } = fixture()
  const patch = facePatch(geometry, anchor)!
  expect(patch.uvs.every((n) => n >= -1e-8 && n <= 1 + 1e-8)).toBe(true)
  const weights = Array.from({ length: (built.positions.length / 3) * 4 }, (_, i) =>
    i % 4 === 0 ? 1 : 0,
  )
  const skin = faceSkin(patch, weights, weights)
  expect(skin.weights.every((n, i) => n === (i % 4 === 0 ? 1 : 0))).toBe(true)
  expect(facePatch(geometry, { ...anchor, topology: 'outra' })).toBeNull()
  expect(() => readAttachment({ ...anchor, weights: [1, 1, 0] })).toThrow()
  expect(() => readAttachment({ ...anchor, sheet: 'AA==' })).toThrow()
})
