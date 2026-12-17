import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
} from 'three'
import type { Vec3 } from '../core/model'

/**
 * A mesa da Faísca (16/12/2026, prancha 3 do canvas): o tampo azul-claro com as casas em linhas
 * brancas, as duas bordas mais escuras e a BANDEIRINHA laranja presa num canto. É ajudante de
 * tela, como o chão quadriculado e o molde: fica fora do toque (só as peças são tocadas), da foto
 * da galeria e do arquivo exportado. A bandeirinha não gira com a câmera: é ela que mostra que a
 * mesa virou ("é o mesmo modelo, de outro lado").
 */
export const TURNTABLE_TABLE_COLORS = {
  top: 0xc4d5ea,
  sideZ: 0xa9bdd8,
  sideX: 0x96adcb,
  line: 0xffffff,
  pole: 0x0f1a33,
  flag: 0xff9f43,
} as const

/** A espessura do tampo, abaixo do chão (y = 0 é a face de cima, onde as peças pousam). */
const THICKNESS = 0.4
const CELL = 2

export class SceneTurntableTable {
  readonly root = new Group()
  private half: number | null = null

  constructor() {
    this.root.name = 'molda-turntable-table'
    this.root.visible = false
  }

  /** O canto da bandeirinha (+x, +z): o mais perto de quem olha na parada 0. */
  static flagCorner(half: number): Vec3 {
    return [half, 0, half]
  }

  get flag() {
    return this.root.getObjectByName('molda-turntable-flag') ?? null
  }

  update(half: number | null): void {
    if (half === this.half) return
    this.clear()
    this.half = half
    this.root.visible = half !== null
    if (half === null) return
    const size = half * 2
    const side = (color: number) => new MeshBasicMaterial({ color })
    // BoxGeometry: +x, −x, +y, −y, +z, −z.
    const slab = new Mesh(new BoxGeometry(size, THICKNESS, size), [
      side(TURNTABLE_TABLE_COLORS.sideX),
      side(TURNTABLE_TABLE_COLORS.sideX),
      side(TURNTABLE_TABLE_COLORS.top),
      side(TURNTABLE_TABLE_COLORS.sideX),
      side(TURNTABLE_TABLE_COLORS.sideZ),
      side(TURNTABLE_TABLE_COLORS.sideZ),
    ])
    // Um fio abaixo do chão: a sombra das peças (que mora em y ≈ 0) fica por cima do tampo.
    slab.position.set(0, -THICKNESS / 2 - 0.004, 0)
    slab.name = 'molda-turntable-slab'
    const positions: number[] = []
    for (let line = -half + CELL; line < half; line += CELL)
      positions.push(line, 0, -half, line, 0, half, -half, 0, line, half, 0, line)
    const lines = new LineSegments(
      new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3)),
      new LineBasicMaterial({
        color: TURNTABLE_TABLE_COLORS.line,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
    )
    lines.position.y = -0.002
    lines.name = 'molda-turntable-lines'
    const [x, , z] = SceneTurntableTable.flagCorner(half)
    const flag = new Group()
    flag.name = 'molda-turntable-flag'
    flag.position.set(x, 0, z)
    const pole = new Mesh(
      new CylinderGeometry(0.06, 0.06, 1.6, 8),
      new MeshBasicMaterial({ color: TURNTABLE_TABLE_COLORS.pole }),
    )
    pole.position.y = 0.8
    const cloth = new Mesh(
      new BufferGeometry().setAttribute(
        'position',
        new Float32BufferAttribute([0, 1.6, 0, 0, 1.0, 0, 0.9, 1.3, 0.0], 3),
      ),
      new MeshBasicMaterial({ color: TURNTABLE_TABLE_COLORS.flag, side: DoubleSide }),
    )
    flag.add(pole, cloth)
    this.root.add(slab, lines, flag)
  }

  private clear(): void {
    this.root.traverse((object) => {
      const item = object as Mesh | LineSegments
      if (!('geometry' in item) || !item.geometry) return
      item.geometry.dispose()
      const material = item.material
      if (Array.isArray(material)) for (const entry of material) entry.dispose()
      else material.dispose()
    })
    this.root.clear()
  }

  dispose(): void {
    this.clear()
    this.half = null
  }
}
