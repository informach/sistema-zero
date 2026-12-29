import type { Expression } from '@sistemazero/core/character-face'
import {
  AmbientLight,
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DirectionalLight,
  Mesh,
  MeshLambertMaterial,
  OrthographicCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Triangle,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { attach, type FaceAttachment } from '../model/expressions'
import { compositeSceneImage, sceneBaseColor, scenePalette } from '../scene/composite'
import type { MoldaSceneDocument, SceneGeometry } from '../scene/document'
import { buildSceneGeometry } from '../scene/geometry'
import { addFaceLayer } from './faceLayer'

/** Isolated work surface: hits cannot pass through the first visible triangle. */
export function createFaceStudio(
  canvas: HTMLCanvasElement,
  model: MoldaSceneDocument,
  part: SceneGeometry,
  materialId: string,
) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.001, 512)
  const built = buildSceneGeometry(part)
  const resource = new BufferGeometry()
  resource.setAttribute('position', new BufferAttribute(built.positions, 3))
  resource.setAttribute('normal', new BufferAttribute(built.normals, 3))
  resource.computeBoundingSphere()
  const paint = model.materials.find((m) => m.id === materialId)
  const color = paint ? sceneBaseColor(paint, scenePalette(model)) : null
  resource.setAttribute('uv', new BufferAttribute(built.uvs, 2))
  const image = model.images.find((i) => i.id === paint?.colorImageId)
  const map =
    image && color
      ? new DataTexture(
          compositeSceneImage(image, scenePalette(model), color),
          image.width,
          image.height,
        )
      : null
  if (map) {
    map.colorSpace = SRGBColorSpace
    map.needsUpdate = true
  }
  const material = new MeshLambertMaterial({
    map,
    color: map
      ? 0xffffff
      : color
        ? new Color().setRGB(color[0], color[1], color[2], 'srgb')
        : 0xcccccc,
  })
  const mesh = new Mesh(resource, material)
  const key = new DirectionalLight(0xffffff, 1.65)
  key.position.set(4, 6, 8)
  scene.add(mesh, new AmbientLight(0xffffff, 2.1), key)
  const { center, radius } = resource.boundingSphere!
  camera.far = Math.max(512, 8 * radius)
  let yaw = 0,
    pitch = 0,
    release: (() => void) | undefined
  let disposed = false
  function render() {
    if (disposed) return
    const width = canvas.clientWidth || 360,
      height = canvas.clientHeight || 300
    const size = radius * 1.09 * Math.max(1, height / width)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(width, height, false)
    camera.top = size
    camera.bottom = -size
    camera.right = (size * width) / height
    camera.left = -camera.right
    camera.position.setFromSphericalCoords(radius * 4, Math.PI / 2 - pitch, yaw).add(center)
    camera.lookAt(center)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  const observer = new ResizeObserver(render)
  observer.observe(canvas)
  render()
  return {
    rotate(x: number, y: number) {
      yaw += x
      pitch = Math.min(1.56, Math.max(-1.56, pitch + y))
      render()
    },
    pick(x: number, y: number) {
      const ray = new Raycaster()
      ray.setFromCamera(new Vector2(x * 2 - 1, 1 - y * 2), camera)
      const hit = ray.intersectObject(mesh, false)[0]
      if (!hit?.face || hit.faceIndex == null) return null
      const pos = resource.getAttribute('position')
      const pt = (index: number) => new Vector3().fromBufferAttribute(pos, index)
      const { a, b, c } = hit.face
      const coord = Triangle.getBarycoord(
        mesh.worldToLocal(hit.point),
        pt(a),
        pt(b),
        pt(c),
        new Vector3(),
      )
      if (!coord) return null
      coord.clampScalar(0, 1)
      return attach(part, built, hit.faceIndex, [coord.x, coord.y, coord.z])
    },
    preview(anchor: FaceAttachment | null, expression: Expression, outline: boolean) {
      release?.()
      release = anchor ? addFaceLayer(mesh, part, anchor, render, expression, outline) : undefined
      render()
    },
    dispose() {
      disposed = true
      observer.disconnect()
      release?.()
      resource.dispose()
      material.dispose()
      map?.dispose()

      renderer.dispose()
    },
  }
}
export type FaceStudio = ReturnType<typeof createFaceStudio>
