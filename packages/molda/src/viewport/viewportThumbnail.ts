import {
  Color,
  type Object3D,
  PerspectiveCamera,
  type Scene,
  SRGBColorSpace,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import type { Bounds } from '../model/transform'
import { encodeThumb } from './thumbEncoder'
import { rad } from './viewportMath'

/**
 * A foto do cartão é 8:5, o formato dos cartões das galerias das criações (o cartão
 * 4:3 do próprio Molda corta só as sobras dos lados). O enquadramento cabe a esfera
 * do modelo na ALTURA, que é a dimensão menor, então nada importante sai no corte.
 */
const THUMB_WIDTH = 256
const THUMB_HEIGHT = 160

/** Recursos e estado temporário usados para fotografar o palco sem suas ajudas. */
export class ViewportThumbnail {
  private readonly camera = new PerspectiveCamera(40, THUMB_WIDTH / THUMB_HEIGHT, 0.1, 500)
  private readonly target = new WebGLRenderTarget(THUMB_WIDTH, THUMB_HEIGHT, {
    colorSpace: SRGBColorSpace,
  })

  constructor(
    private readonly renderer: WebGLRenderer,
    private readonly background: string,
  ) {}

  render(
    scene: Scene,
    bounds: Bounds,
    hiddenObjects: readonly Object3D[],
    capture?: { size: number; angle: number; elevation?: number },
  ): string | null {
    const width = capture?.size ?? THUMB_WIDTH
    const height = capture?.size ?? THUMB_HEIGHT
    if (
      !Number.isInteger(width) ||
      width < 1 ||
      width > 1024 ||
      (capture && !Number.isFinite(capture.angle)) ||
      (capture?.elevation !== undefined && !Number.isFinite(capture.elevation))
    )
      return null
    this.target.setSize(width, height)
    this.camera.aspect = width / height
    const { min, max } = bounds
    const center = new Vector3((min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2)
    const radius = Math.max(
      new Vector3(max[0] - min[0], max[1] - min[1], max[2] - min[2]).length() / 2,
      1,
    )
    const distance = (radius / Math.sin(rad(this.camera.fov) / 2)) * 1.1
    this.camera.position
      .copy(center)
      .addScaledVector(
        capture
          ? new Vector3(
              Math.sin(capture.angle),
              capture.elevation ?? 0.5,
              Math.cos(capture.angle),
            ).normalize()
          : new Vector3(1, 0.75, 1.35).normalize(),
        distance,
      )
    this.camera.lookAt(center)
    this.camera.near = Math.max(0.0001, distance - radius * 2)
    this.camera.far = distance + radius * 3
    this.camera.updateProjectionMatrix()

    const visibility = hiddenObjects.map((object) => object.visible)
    for (const object of hiddenObjects) object.visible = false
    const previousTarget = this.renderer.getRenderTarget()
    const previousClear = new Color()
    this.renderer.getClearColor(previousClear)
    const previousAlpha = this.renderer.getClearAlpha()
    try {
      this.renderer.setRenderTarget(this.target)
      this.renderer.setClearColor(new Color(this.background), 1)
      this.renderer.clear()
      this.renderer.render(scene, this.camera)
      const pixels = new Uint8Array(width * height * 4)
      this.renderer.readRenderTargetPixels(this.target, 0, 0, width, height, pixels)
      return encodeThumb(pixels, width, height, !!capture)
    } catch {
      return null
    } finally {
      this.renderer.setRenderTarget(previousTarget)
      this.renderer.setClearColor(previousClear, previousAlpha)
      hiddenObjects.forEach((object, index) => {
        object.visible = visibility[index] ?? true
      })
      if (capture) this.target.setSize(THUMB_WIDTH, THUMB_HEIGHT)
    }
  }

  dispose(): void {
    this.target.dispose()
  }
}
