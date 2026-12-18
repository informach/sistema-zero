import {
  BoxGeometry,
  BufferGeometry,
  type Camera,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  LineDashedMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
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
  /**
   * O robô do jogo ao lado (Inventor, 17/12/2026): a régua de tamanho, 1 casa de largura por 2
   * blocos de altura. Vermelho como no jogo; ausente ou `null` = sem robô.
   */
  robo?: { min: Vec3; max: Vec3 } | null
  /** A caixa de contato do jogo (Inventor), tracejada em amarelo; ausente ou `null` = sem caixa. */
  contato?: { min: Vec3; max: Vec3 } | null
  /**
   * Os eixos x, y e z do Inventor a partir de um canto da mesa; ausente ou `null` = sem eixos. O
   * Arquiteto (17/12/2026) desenha o referencial escolhido a partir da peça: `dirs` são as direções
   * de x, y e z (do mundo, da peça girada ou da vista); ausente = as do mundo.
   */
  eixos?: { origin: Vec3; size: number; dirs?: readonly [Vec3, Vec3, Vec3] } | null
  /**
   * O fantasma da previsão do Arquiteto (17/12/2026): onde a criança acha que a peça vai parar, em
   * roxo tracejado. Só na tela, como o resto; ausente ou `null` = sem fantasma.
   */
  fantasma?: { min: Vec3; max: Vec3 } | null
  /** As sombras no chão das peças que estão no alto (a pegada de cada uma, em y = 0). */
  sombras?: ReadonlyArray<{ min: Vec3; max: Vec3 }> | null
  /**
   * O pivô à vista do Visionário (18/12/2026): o ponto vermelho em volta do qual a peça escolhida
   * gira, por cima de tudo. Ausente ou `null` = sem ponto.
   */
  pivo?: Vec3 | null
  /**
   * As cotas do Visionário (18/12/2026): uma linha com duas pontas e o rótulo em metros (o rótulo
   * mora na camada em HTML, `SceneCotaLabels`). Ausente ou vazio = sem cotas.
   */
  cotas?: ReadonlyArray<SceneCota> | null
}

/** Uma cota: de um ponto a outro, com o rótulo já escrito ("2,40 m"). */
export interface SceneCota {
  from: Vec3
  to: Vec3
  rotulo: string
}

/** O cinza do boneco e o magenta da medida, os do canvas. */
export const BONECO_COLOR = 0x46536e
export const MEDIDA_COLOR = 0xc8246f
export const FRENTE_COLOR = 0xffc02e
/** O robô do jogo (corpo vermelho e visor azul) e os eixos x, y, z do Inventor. */
export const ROBO_COLOR = 0xcf3f36
export const ROBO_VISOR_COLOR = 0x6e9bff
export const CONTATO_COLOR = 0xffc02e
export const EIXO_COLORS = [0xcf3f36, 0x0b7a54, 0x1b5cf3] as const
export const FANTASMA_COLOR = 0x6d3bf5
/** A cor do Visionário (#A3271F) nas cotas e o vermelho do pivô à vista. */
export const COTA_COLOR = 0xa3271f
export const PIVO_COLOR = 0xcf3f36

/** Uma caixa tracejada por cima de tudo (a de contato do Inventor e o fantasma do Arquiteto). */
function dashedBox(box3: { min: Vec3; max: Vec3 }, color: number, name: string): LineSegments {
  const [x0, y0, z0] = box3.min
  const [x1, y1, z1] = box3.max
  const c = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y0, z1],
    [x0, y0, z1],
    [x0, y1, z0],
    [x1, y1, z0],
    [x1, y1, z1],
    [x0, y1, z1],
  ] as const
  const edges = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ] as const
  const box = new LineSegments(
    new BufferGeometry().setAttribute(
      'position',
      new Float32BufferAttribute(
        edges.flatMap(([a, b]) => [...c[a], ...c[b]]),
        3,
      ),
    ),
    new LineDashedMaterial({
      color,
      dashSize: 0.3,
      gapSize: 0.22,
      depthTest: false,
    }),
  )
  box.computeLineDistances()
  box.renderOrder = 12
  box.name = name
  return box
}

const key = (state: SceneReferenceGuideState | null) => JSON.stringify(state)

export class SceneReferenceGuide {
  readonly root = new Group()
  private current = key(null)

  constructor() {
    this.root.name = 'molda-reference-guide'
    this.root.visible = false
  }

  private labels: ReadonlyArray<{ at: Vec3; text: string }> = []

  update(state: SceneReferenceGuideState | null): void {
    const next = key(state)
    if (next === this.current) return
    this.current = next
    this.clear()
    this.labels = (state?.cotas ?? []).map((cota) => ({
      at: [
        (cota.from[0] + cota.to[0]) / 2,
        (cota.from[1] + cota.to[1]) / 2,
        (cota.from[2] + cota.to[2]) / 2,
      ] as Vec3,
      text: cota.rotulo,
    }))
    const visible =
      !!state &&
      (state.boneco !== null ||
        state.medida !== null ||
        !!state.frente ||
        !!state.robo ||
        !!state.contato ||
        !!state.eixos ||
        !!state.fantasma ||
        !!state.sombras?.length ||
        !!state.pivo ||
        !!state.cotas?.length)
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
    this.addInventor(state)
    this.addVisionario(state)
  }

  /** As cotas e o pivô à vista do Visionário: por cima de tudo, fora do toque e da foto. */
  private addVisionario(state: SceneReferenceGuideState): void {
    if (state.pivo) {
      const ponto = new Mesh(
        new SphereGeometry(0.22, 16, 12),
        new MeshBasicMaterial({ color: PIVO_COLOR, depthTest: false }),
      )
      ponto.position.set(...state.pivo)
      ponto.renderOrder = 14
      ponto.name = 'molda-pivo-ponto'
      this.root.add(ponto)
    }
    for (const [i, cota] of (state.cotas ?? []).entries()) {
      const { from, to } = cota
      const d: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
      // As duas pontas: um traço curto em pé (ou deitado, na cota de altura) em cada extremo.
      const tick: Vec3 =
        Math.abs(d[1]) > Math.abs(d[0]) + Math.abs(d[2]) ? [0.25, 0, 0] : [0, 0.25, 0]
      const pontas = [from, to].flatMap((p) => [
        p[0] - tick[0],
        p[1] - tick[1],
        p[2] - tick[2],
        p[0] + tick[0],
        p[1] + tick[1],
        p[2] + tick[2],
      ])
      const line = new LineSegments(
        new BufferGeometry().setAttribute(
          'position',
          new Float32BufferAttribute([...from, ...to, ...pontas], 3),
        ),
        new LineBasicMaterial({ color: COTA_COLOR, depthTest: false }),
      )
      line.renderOrder = 13
      line.name = `molda-cota-${i}`
      this.root.add(line)
    }
  }

  /** Os rótulos das cotas (o meio de cada linha e o texto), para a camada em HTML. */
  cotaLabels(): ReadonlyArray<{ at: Vec3; text: string }> {
    return this.labels
  }

  /** O robô, a caixa de contato e os eixos do Inventor. */
  private addInventor(state: SceneReferenceGuideState): void {
    if (state.robo) {
      const [x0, y0, z0] = state.robo.min
      const [x1, y1, z1] = state.robo.max
      const w = x1 - x0
      const d = z1 - z0
      const h = y1 - y0
      const bodyHeight = h * 0.7
      const body = new Mesh(
        new BoxGeometry(w * 0.7, bodyHeight, d * 0.6),
        new MeshStandardMaterial({ color: ROBO_COLOR, roughness: 1 }),
      )
      body.position.set((x0 + x1) / 2, y0 + bodyHeight / 2, (z0 + z1) / 2)
      body.name = 'molda-robo-body'
      const headHeight = h - bodyHeight
      const head = new Mesh(
        new BoxGeometry(w * 0.55, headHeight * 0.9, d * 0.5),
        new MeshStandardMaterial({ color: ROBO_VISOR_COLOR, roughness: 1 }),
      )
      head.position.set((x0 + x1) / 2, y1 - headHeight * 0.45, (z0 + z1) / 2)
      head.name = 'molda-robo-head'
      this.root.add(body, head)
    }
    if (state.contato) this.root.add(dashedBox(state.contato, CONTATO_COLOR, 'molda-contato-box'))
    if (state.fantasma)
      this.root.add(dashedBox(state.fantasma, FANTASMA_COLOR, 'molda-fantasma-box'))
    for (const [i, sombra] of (state.sombras ?? []).entries()) {
      const w = sombra.max[0] - sombra.min[0]
      const d = sombra.max[2] - sombra.min[2]
      if (!(w > 0 && d > 0)) continue
      const plane = new Mesh(
        new BoxGeometry(w, 0.01, d),
        new MeshBasicMaterial({
          color: 0x0f1a33,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
        }),
      )
      plane.position.set(
        (sombra.min[0] + sombra.max[0]) / 2,
        0.006,
        (sombra.min[2] + sombra.max[2]) / 2,
      )
      plane.name = `molda-sombra-${i}`
      this.root.add(plane)
    }
    if (state.eixos) {
      const { origin, size, dirs } = state.eixos
      for (const axis of [0, 1, 2] as const) {
        const end: [number, number, number] = [origin[0], origin[1], origin[2]]
        if (dirs) for (const i of [0, 1, 2] as const) end[i] += dirs[axis][i] * size
        else end[axis] += size
        const line = new Line(
          new BufferGeometry().setAttribute(
            'position',
            new Float32BufferAttribute([...origin, ...end], 3),
          ),
          new LineBasicMaterial({ color: EIXO_COLORS[axis], depthTest: false }),
        )
        line.renderOrder = 13
        line.name = `molda-eixo-${'xyz'[axis]}`
        this.root.add(line)
      }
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
    this.labels = []
    this.current = key(null)
  }
}

/** Onde cada rótulo de cota cai na tela, em px do canvas (fora da tela ou atrás da câmera: fora). */
export function cotaLabelPositions(
  camera: Camera,
  labels: ReadonlyArray<{ at: Vec3; text: string }>,
  width: number,
  height: number,
): Array<{ text: string; x: number; y: number }> {
  if (!width || !height) return []
  camera.updateMatrixWorld()
  const point = new Vector3()
  const out: Array<{ text: string; x: number; y: number }> = []
  for (const label of labels) {
    point.set(...label.at).project(camera)
    if (Math.abs(point.z) > 1) continue
    const x = ((point.x + 1) * width) / 2
    const y = ((1 - point.y) * height) / 2
    if (x < 0 || y < 0 || x > width || y > height) continue
    out.push({ text: label.text, x, y })
  }
  return out
}

/**
 * Os rótulos das cotas em HTML por cima do canvas, desenhados no MESMO quadro do render (como as
 * casas da mesa, `SceneGroundLabels`): nunca entram na foto, no `renderThumb` nem no .glb, e são
 * `aria-hidden` (quem lê as cotas em voz alta é a coluna).
 */
export class SceneCotaLabels {
  private readonly element: HTMLDivElement
  constructor(private readonly canvas: HTMLCanvasElement) {
    this.element = canvas.ownerDocument.createElement('div')
    this.element.className = 'mld-cotas'
    this.element.setAttribute('aria-hidden', 'true')
    this.element.hidden = true
    canvas.parentElement?.append(this.element)
  }
  draw(camera: Camera, labels: ReadonlyArray<{ at: Vec3; text: string }>, visible = true) {
    const placed = visible
      ? cotaLabelPositions(camera, labels, this.canvas.clientWidth, this.canvas.clientHeight)
      : []
    this.element.hidden = placed.length === 0
    while (this.element.children.length > placed.length) this.element.lastElementChild?.remove()
    while (this.element.children.length < placed.length)
      this.element.append(this.canvas.ownerDocument.createElement('span'))
    placed.forEach((label, i) => {
      const span = this.element.children.item(i)
      if (!(span instanceof HTMLElement)) return
      if (span.textContent !== label.text) span.textContent = label.text
      span.style.left = `${label.x}px`
      span.style.top = `${label.y}px`
    })
  }
  dispose() {
    this.element.remove()
  }
}
