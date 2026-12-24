import { type Expression, faceUrl } from '@sistemazero/core/character-face'
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DetachedBindMode,
  Float32BufferAttribute,
  LinearFilter,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  SkinnedMesh,
  SRGBColorSpace,
  Texture,
  WireframeGeometry,
} from 'three'
import {
  decodeSheet,
  type FaceAttachment,
  faceArt,
  facePatch,
  faceSize,
  faceSkin,
  sheetWidth,
} from '../model/expressions'
import type { SceneGeometry } from '../scene/document'

/** Uses the same vertices and UVs as the exported model. No paint layer is modified. */
export function addFaceLayer(
  parent: Mesh,
  part: SceneGeometry,
  anchor: FaceAttachment,
  refresh: (() => void) | null,
  emotion: Expression = 'normal',
  guide = false,
) {
  const patch = facePatch(part, anchor)
  if (!patch) return
  const geom = new BufferGeometry()
  geom.setAttribute('position', new Float32BufferAttribute(patch.positions, 3))
  geom.setAttribute('normal', new Float32BufferAttribute(patch.normals, 3))
  geom.setAttribute('uv', new Float32BufferAttribute(patch.uvs, 2))
  const data =
    !refresh && 'sheet' in anchor && typeof anchor.sheet === 'string'
      ? decodeSheet(anchor.sheet)
      : null
  const img = data ? null : new Image()
  const map = data ? new DataTexture(data, sheetWidth, faceSize) : new Texture(img!)
  if (data) {
    map.repeat.x = faceSize / sheetWidth
    map.minFilter = LinearFilter
    map.magFilter = LinearFilter
    map.needsUpdate = true
  }
  map.colorSpace = SRGBColorSpace
  map.flipY = false
  const material = new MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const mesh =
    parent instanceof SkinnedMesh ? new SkinnedMesh(geom, material) : new Mesh(geom, material)
  if (parent instanceof SkinnedMesh && mesh instanceof SkinnedMesh) {
    const skin = faceSkin(
      patch,
      parent.geometry.getAttribute('skinIndex').array,
      parent.geometry.getAttribute('skinWeight').array,
    )
    geom.setAttribute('skinIndex', new BufferAttribute(skin.indices, 4))
    geom.setAttribute('skinWeight', new BufferAttribute(skin.weights, 4))
    mesh.bindMode = DetachedBindMode
    mesh.bind(parent.skeleton, parent.bindMatrix)
    mesh.frustumCulled = false
  }
  mesh.renderOrder = 3
  mesh.visible = !!data
  mesh.raycast = () => {}
  parent.add(mesh)
  if (img) {
    img.onload = () => {
      map.needsUpdate = true
      mesh.visible = true
      refresh?.()
    }
    img.src = faceUrl(faceArt(anchor), emotion, 256, 256)
  }
  const frame = guide
    ? new LineSegments(
        new WireframeGeometry(geom),
        new LineBasicMaterial({ color: 0x3488ff, transparent: true, opacity: 0.18 }),
      )
    : null
  if (frame) mesh.add(frame)
  return () => {
    if (img) img.onload = null
    mesh.removeFromParent()
    frame?.geometry.dispose()
    frame?.material.dispose()
    geom.dispose()
    map.dispose()
    material.dispose()
  }
}
