import {
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Line,
  LineDashedMaterial,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three'
import type { Vec3 } from '../core/model'

/**
 * As referências do Construtor (17/12/2026, prancha 3 do canvas do Construtor): o BONECO de
 * comparar (2 blocos de altura numa casa) e a linha do MEDIR entre duas peças. São ajudantes de
 * tela, como o molde (`SceneMoldeGuide`): fora do toque (só as peças são tocadas), da foto da
 * galeria e de toda exportação, e nunca no documento.
 */
export interface SceneReferenceGuideState {
  /** O espaço do boneco (a caixa de uma casa por 2 blocos); `null` = sem boneco. */
  boneco: { min: Vec3; max: Vec3 } | null
  /** A linha do Medir, de uma borda à outra; `null` = sem medida. */
  medida: { from: Vec3; to: Vec3 } | null
  /**
   * A setinha amarela da frente da peça escolhida (no Girar): o meio do topo, a direção da frente
   * no chão (x, z) e o tamanho. Ausente ou `null` = sem setinha.
   */
  frente?: { at: Vec3; dir: [number, number]; size: number } | null
}

/** O cinza do boneco e o magenta da medida, os do canvas. */
export const BONECO_COLOR = 0x46536e
export const MEDIDA_COLOR = 0xc8246f
export const FRENTE_COLOR = 0xffc02e

const key = (state: SceneReferenceGuideState | null) => JSON.stringify(state)

export class SceneReferenceGuide {
  readonly root = new Group()
  private current = key(null)

  constructor() {
    this.root.name = 'molda-reference-guide'
    this.root.visible = false
  }

  update(state: SceneReferenceGuideState | null): void {
    const next = key(state)
    if (next === this.current) return
    this.current = next
    this.clear()
    const visible = !!state && (state.boneco !== null || state.medida !== null || !!state.frente)
    this.root.visible = visible
    if (!state || !visible) return
    if (state.boneco) {
      const [x0, y0, z0] = state.boneco.min
      const [x1, y1, z1] = state.boneco.max
      const height = y1 - y0
      const width = Math.min(x1 - x0, z1 - z0)
      const material = new MeshStandardMaterial({ color: BONECO_COLOR, roughness: 1 })
      // O corpo até 3/4 da altura e a cabeça por cima, no meio da casa.
      const bodyHeight = height * 0.72
      const body = new Mesh(new BoxGeometry(width * 0.5, bodyHeight, width * 0.32), material)
      body.position.set((x0 + x1) / 2, y0 + bodyHeight / 2, (z0 + z1) / 2)
      body.name = 'molda-boneco-body'
      const radius = Math.min(width * 0.2, (height - bodyHeight) / 2)
      const head = new Mesh(new SphereGeometry(radius, 16, 12), material.clone())
      head.position.set((x0 + x1) / 2, y1 - radius, (z0 + z1) / 2)
      head.name = 'molda-boneco-head'
      this.root.add(body, head)
    }
    if (state.medida) {
      const { from, to } = state.medida
      const line = new Line(
        new BufferGeometry().setAttribute(
          'position',
          new Float32BufferAttribute([...from, ...to], 3),
        ),
        new LineDashedMaterial({
          color: MEDIDA_COLOR,
          dashSize: 0.4,
          gapSize: 0.3,
          depthTest: false,
        }),
      )
      line.computeLineDistances()
      line.renderOrder = 12
      line.name = 'molda-medida-line'
      this.root.add(line)
    }
    if (state.frente) {
      const { at, dir, size } = state.frente
      const [dx, dz] = dir
      const tip = 0.45 * size
      const back = 0.15 * size
      const side = 0.22 * size
      const y = at[1] + 0.02
      const arrow = new Mesh(
        new BufferGeometry().setAttribute(
          'position',
          new Float32BufferAttribute(
            [
              at[0] + dx * tip,
              y,
              at[2] + dz * tip,
              at[0] - dx * back - dz * side,
              y,
              at[2] - dz * back + dx * side,
              at[0] - dx * back + dz * side,
              y,
              at[2] - dz * back - dx * side,
            ],
            3,
          ),
        ),
        new MeshBasicMaterial({ color: FRENTE_COLOR, side: DoubleSide, depthTest: false }),
      )
      arrow.renderOrder = 13
      arrow.name = 'molda-frente-arrow'
      this.root.add(arrow)
    }
  }

  private clear(): void {
    for (const child of this.root.children) {
      const object = child as Mesh | Line
      object.geometry.dispose()
      const material = object.material
      if (Array.isArray(material)) for (const m of material) m.dispose()
      else material.dispose()
    }
    this.root.clear()
  }

  dispose(): void {
    this.clear()
    this.current = key(null)
  }
}
