import {
  type Camera,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  OrthographicCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import type { Bounds } from '../model/transform'
import type { SceneRenderResource } from './sceneRenderResource'
import { type SceneTurntableStop, ViewportCamera } from './viewportCamera'

/**
 * ⭐ As "4 vistas" do Molda do Inventor (17/12/2026): QUATRO áreas no MESMO WebGL, cada uma com a
 * sua câmera (a diagonal da mesa e as ortográficas de frente, de lado e de cima), desenhadas com
 * `setScissor`/`setViewport`. O render continua sob demanda (o `DemandRenderLoop` do palco).
 *
 * - Toque: a área sob o ponteiro escolhe a câmera do raio (`pick`). Nas 4 vistas não há arrasto
 *   de peça: mexer é pela coluna (o toque só escolhe).
 * - Quadros por segundo: o medidor (`SceneQuadFrameMeter`) só conta quadros seguidos (movimento ou
 *   animação). Abaixo de 30 por segundo, as três vistas pequenas viram FOTOS (texturas desenhadas
 *   uma vez) e só a diagonal segue ao vivo; as fotos são refeitas ao soltar (quando os quadros
 *   param). Sem WebGL de verdade (os testes), tudo continua desenhado ao vivo.
 */
export type SceneQuadArea = 'diagonal' | 'front' | 'right' | 'top'
export const SCENE_QUAD_AREAS: readonly SceneQuadArea[] = ['diagonal', 'front', 'right', 'top']

/** O espaço entre as áreas, em pixels de tela. */
export const SCENE_QUAD_GAP = 6

export interface SceneQuadRect {
  x: number
  /** Do alto (como o DOM); o WebGL conta de baixo, e quem desenha converte. */
  y: number
  width: number
  height: number
}

/** As quatro áreas em grade 2 × 2, na ordem de `SCENE_QUAD_AREAS`. */
export function sceneQuadRects(
  width: number,
  height: number,
  gap = SCENE_QUAD_GAP,
): SceneQuadRect[] {
  const w = Math.max(1, (width - gap) / 2)
  const h = Math.max(1, (height - gap) / 2)
  return [0, 1, 2, 3].map((i) => ({
    x: (i % 2) * (w + gap),
    y: Math.floor(i / 2) * (h + gap),
    width: w,
    height: h,
  }))
}

/** A área sob um ponto (relativo ao canto do palco); `-1` no espaço entre elas. */
export function sceneQuadAreaAt(rects: readonly SceneQuadRect[], x: number, y: number): number {
  return rects.findIndex(
    (rect) => x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height,
  )
}

/** Quadros por segundo abaixo disto viram fotos. */
export const SCENE_QUAD_MIN_FPS = 30

/**
 * Mede os quadros SEGUIDOS (menos de `gapMs` entre um e outro): parado não conta. Depois de
 * `samples` intervalos com a média acima de 1/30 s, `slow` fica ligado (até `reset`).
 */
export class SceneQuadFrameMeter {
  private last: number | null = null
  private average = 0
  private count = 0
  slow = false

  constructor(
    private readonly samples = 12,
    private readonly gapMs = 150,
  ) {}

  /** Registra um quadro; devolve `true` quando ESTE quadro ligou o modo de fotos. */
  sample(now: number): boolean {
    const last = this.last
    this.last = now
    if (this.slow || last === null) return false
    const interval = now - last
    if (interval <= 0 || interval > this.gapMs) {
      this.count = 0
      this.average = 0
      return false
    }
    this.count += 1
    this.average += (interval - this.average) / Math.min(this.count, this.samples)
    if (this.count >= this.samples && this.average > 1000 / SCENE_QUAD_MIN_FPS) {
      this.slow = true
      return true
    }
    return false
  }

  /** Quadros por segundo da média atual (0 sem medida). */
  get fps(): number {
    return this.average > 0 ? 1000 / this.average : 0
  }

  reset(): void {
    this.last = null
    this.average = 0
    this.count = 0
    this.slow = false
  }
}

interface QuadRenderer {
  render(scene: Object3D, camera: Camera): void
  setScissor?(x: number, y: number, width: number, height: number): void
  setViewport?(x: number, y: number, width: number, height: number): void
  setScissorTest?(on: boolean): void
}

const VIEW_OF: Record<Exclude<SceneQuadArea, 'diagonal'>, 'front' | 'right' | 'top'> = {
  front: 'front',
  right: 'right',
  top: 'top',
}

export class SceneQuadView {
  /** Uma câmera por área, na ordem de `SCENE_QUAD_AREAS`. */
  readonly rigs = SCENE_QUAD_AREAS.map(() => new ViewportCamera('orthographic'))
  readonly meter = new SceneQuadFrameMeter()
  private frameKey = ''
  private rects: SceneQuadRect[] = []
  private photos: WebGLRenderTarget[] | null = null
  private photosDirty = true
  private refresh: ReturnType<typeof setTimeout> | null = null
  private blit: { scene: Scene; camera: OrthographicCamera; material: MeshBasicMaterial } | null =
    null
  private disposed = false

  constructor(
    private readonly renderer: QuadRenderer,
    private readonly scene: Scene,
    private readonly request: () => void,
  ) {}

  /** Fotos nas três pequenas (o medidor viu menos de 30 quadros por segundo). */
  get mode(): 'live' | 'photos' {
    return this.meter.slow ? 'photos' : 'live'
  }

  /** As áreas de agora (relativas ao canto do palco). */
  get areas(): readonly SceneQuadRect[] {
    return this.rects
  }

  /** Enquadra as quatro câmeras na mesa (ou na criação); só refaz quando algo mudou. */
  frame(
    bounds: Bounds | null,
    stop: SceneTurntableStop,
    width: number,
    height: number,
    force = false,
  ): void {
    const rects = sceneQuadRects(width, height)
    const key = JSON.stringify([bounds, stop, rects[0]!.width, rects[0]!.height])
    this.rects = rects
    if (!force && key === this.frameKey) return
    this.frameKey = key
    const aspect = rects[0]!.width / rects[0]!.height
    for (const [i, rig] of this.rigs.entries()) {
      rig.aspect = aspect
      const area = SCENE_QUAD_AREAS[i]!
      if (area === 'diagonal') rig.setTurntableStop(stop, bounds)
      else rig.setView(VIEW_OF[area], bounds)
    }
    this.photosDirty = true
  }

  /** Desenha as quatro áreas (ou a diagonal e as fotos, no modo de fotos). */
  render(width: number, height: number, now: number): void {
    if (this.disposed) return
    const renderer = this.renderer
    if (this.meter.sample(now)) this.photosDirty = true
    const scissor = !!(renderer.setScissor && renderer.setViewport && renderer.setScissorTest)
    if (!scissor) {
      // Sem WebGL de verdade (os testes): as quatro câmeras, uma depois da outra.
      for (const rig of this.rigs) renderer.render(this.scene, rig.camera)
      return
    }
    const real = renderer instanceof WebGLRenderer ? renderer : null
    const photos = this.mode === 'photos' && real ? this.ensurePhotos(real) : null
    renderer.setScissorTest!(true)
    for (const [i, rect] of this.rects.entries()) {
      const y = height - rect.y - rect.height
      renderer.setViewport!(rect.x, y, rect.width, rect.height)
      renderer.setScissor!(rect.x, y, rect.width, rect.height)
      if (i > 0 && photos && this.blit) {
        this.blit.material.map = photos[i - 1]!.texture
        renderer.render(this.blit.scene, this.blit.camera)
      } else renderer.render(this.scene, this.rigs[i]!.camera)
    }
    renderer.setScissorTest!(false)
    renderer.setViewport!(0, 0, width, height)
    if (photos) this.scheduleRefresh()
  }

  /** As fotos das três pequenas; refeitas quando ficaram velhas. */
  private ensurePhotos(renderer: WebGLRenderer): WebGLRenderTarget[] {
    const rect = this.rects[0]!
    const ratio = renderer.getPixelRatio()
    const w = Math.max(1, Math.round(rect.width * ratio))
    const h = Math.max(1, Math.round(rect.height * ratio))
    if (!this.photos) {
      this.photos = [0, 1, 2].map(() => new WebGLRenderTarget(w, h, { colorSpace: SRGBColorSpace }))
      const material = new MeshBasicMaterial({
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      })
      const scene = new Scene()
      scene.add(new Mesh(new PlaneGeometry(2, 2), material))
      this.blit = { scene, camera: new OrthographicCamera(-1, 1, 1, -1, 0, 1), material }
      this.photosDirty = true
    }
    if (this.photosDirty) this.takePhotos(renderer, w, h)
    return this.photos
  }

  private takePhotos(renderer: WebGLRenderer, w: number, h: number): void {
    if (!this.photos) return
    const previous = renderer.getRenderTarget()
    const scissor = renderer.getScissorTest()
    renderer.setScissorTest(false)
    try {
      for (const [i, target] of this.photos.entries()) {
        if (target.width !== w || target.height !== h) target.setSize(w, h)
        renderer.setRenderTarget(target)
        renderer.clear()
        renderer.render(this.scene, this.rigs[i + 1]!.camera)
      }
    } finally {
      renderer.setRenderTarget(previous)
      renderer.setScissorTest(scissor)
    }
    this.photosDirty = false
  }

  /** "Refeitas ao soltar": parados os quadros, as fotos são tiradas de novo uma vez. */
  private scheduleRefresh(): void {
    if (this.refresh !== null) clearTimeout(this.refresh)
    this.refresh = setTimeout(() => {
      this.refresh = null
      if (this.disposed) return
      this.photosDirty = true
      this.request()
    }, 220)
  }

  /** O que foi tocado: a área sob o ponteiro escolhe a câmera do raio. */
  pick(
    x: number,
    y: number,
    resource: SceneRenderResource,
  ): { area: number; id: string | null } | null {
    const area = sceneQuadAreaAt(this.rects, x, y)
    if (area < 0) return null
    const rect = this.rects[area]!
    const camera = this.rigs[area]!.camera
    camera.updateMatrixWorld(true)
    const ray = new Raycaster()
    ray.setFromCamera(
      new Vector2(((x - rect.x) / rect.width) * 2 - 1, 1 - ((y - rect.y) / rect.height) * 2),
      camera,
    )
    const hit = ray
      .intersectObjects(resource.root.children, false)
      .find((entry) => entry.object.visible && !resource.instanceFor(entry.object)?.locked)
    const instance = hit ? resource.instanceFor(hit.object) : null
    return { area, id: instance?.sourceNodeId ?? null }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    if (this.refresh !== null) clearTimeout(this.refresh)
    this.refresh = null
    for (const target of this.photos ?? []) target.dispose()
    this.photos = null
    if (this.blit) {
      for (const child of this.blit.scene.children) (child as Mesh).geometry.dispose()
      this.blit.material.dispose()
    }
    this.blit = null
  }
}
