import { type Camera, OrthographicCamera, PerspectiveCamera, Vector3 } from 'three'
import {
  casasDaMesaPresa,
  centroDaCasa,
  centroDaCasaPresa,
  letraDaLinha,
  MESA_CASAS,
  MESA_META,
} from '../scene/casasDaMesa'
import type { CameraView } from './types'

export interface GroundCasaLabel {
  eixo: 'coluna' | 'linha'
  text: string
  /** Posição na tela, em px do canvas. */
  x: number
  y: number
}

/** Distância mínima entre dois rótulos do mesmo lado, em px (abaixo disso eles se encostam). */
const MIN_GAP = 18
/** Margem da tela: o rótulo encostado na borda fica cortado. */
const EDGE = 10

/**
 * Os rótulos das casas no chão: os números das colunas numa borda e as letras das linhas na
 * outra, nas duas bordas do chão que ficam do lado da câmera (a frente da vista, como na
 * prancha). A borda acompanha a VISTA e não a borda fixa da mesa: a mesa vai até ±16 e, com a
 * peça enquadrada, a borda de verdade quase sempre fica fora da tela. Então a borda é a linha de
 * casas a três quartos do alcance da vista, a partir do alvo da câmera, presa à mesa. Cada rótulo
 * fica no centro da sua casa (`casasDaMesa`, a mesma conta do "Onde está"), então a letra e o
 * número continuam certos qualquer que seja a borda escolhida. Só os que caem na tela e não
 * encostam no vizinho entram.
 */
export function groundCasaLabels(
  camera: Camera,
  target: Vector3,
  width: number,
  height: number,
): GroundCasaLabel[] {
  if (!width || !height) return []
  camera.updateMatrixWorld()
  const toCamera = camera.getWorldPosition(new Vector3()).sub(target)
  const sx = toCamera.x >= 0 ? 1 : -1
  const sz = toCamera.z >= 0 ? 1 : -1
  const reach =
    camera instanceof OrthographicCamera
      ? (camera.top - camera.bottom) / (2 * camera.zoom)
      : camera instanceof PerspectiveCamera
        ? (toCamera.length() * Math.tan((camera.fov * Math.PI) / 360)) / camera.zoom
        : 8
  // A linha da grade escolhida como borda e o rótulo meia casa para fora dela.
  const borda = (center: number, sign: number) =>
    Math.min(Math.max(Math.round(center + sign * reach * 0.75), -MESA_META), MESA_META) + sign * 0.5
  const bordaZ = borda(target.z, sz)
  const bordaX = borda(target.x, sx)
  const labels: GroundCasaLabel[] = []
  const point = new Vector3()
  for (const eixo of ['coluna', 'linha'] as const) {
    const placed: GroundCasaLabel[] = []
    for (let casa = 0; casa < MESA_CASAS; casa += 1) {
      const centro = centroDaCasa(casa)
      if (eixo === 'coluna') point.set(centro, 0, bordaZ)
      else point.set(bordaX, 0, centro)
      point.project(camera)
      if (Math.abs(point.z) > 1) continue
      const x = ((point.x + 1) * width) / 2
      const y = ((1 - point.y) * height) / 2
      if (x < EDGE || y < EDGE || x > width - EDGE || y > height - EDGE) continue
      if (placed.some((other) => Math.hypot(other.x - x, other.y - y) < MIN_GAP)) continue
      placed.push({ eixo, text: eixo === 'coluna' ? String(casa + 1) : letraDaLinha(casa), x, y })
    }
    labels.push(...placed)
  }
  return labels
}

/** De onde a mesa presa está sendo vista: a diagonal (`mesa`) ou uma das vistas retas. */
export type TurntableLabelView = 'mesa' | Exclude<CameraView, 'free'>

/**
 * As casas da MESA PRESA do Explorador (17/12/2026, `casasDaMesa` → mesa presa): as letras das
 * colunas numa borda e os números das fileiras na outra, presos à MESA (giram com ela, como no
 * canvas). Na diagonal, as letras na borda +z e os números na borda −x; de cima, as letras no alto
 * (borda −z) e os números à esquerda. De frente e de lado o chão é uma linha: nada de rótulos.
 */
export function turntableCasaLabels(
  camera: Camera,
  half: number,
  view: TurntableLabelView,
  width: number,
  height: number,
): GroundCasaLabel[] {
  if (!width || !height || view === 'front' || view === 'right') return []
  camera.updateMatrixWorld()
  const edge = half + 0.9
  const point = new Vector3()
  const labels: GroundCasaLabel[] = []
  const place = (eixo: GroundCasaLabel['eixo'], text: string) => {
    point.project(camera)
    if (Math.abs(point.z) > 1) return
    const x = ((point.x + 1) * width) / 2
    const y = ((1 - point.y) * height) / 2
    if (x < EDGE || y < EDGE || x > width - EDGE || y > height - EDGE) return
    labels.push({ eixo, text, x, y })
  }
  for (let casa = 0; casa < casasDaMesaPresa(half); casa += 1) {
    const centro = centroDaCasaPresa(casa, half)
    point.set(centro, 0, view === 'top' ? -edge : edge)
    place('coluna', letraDaLinha(casa))
    point.set(-edge, 0, centro)
    place('linha', String(casa + 1))
  }
  return labels
}

/**
 * Sobreposição em HTML por cima do canvas, desenhada no MESMO quadro do render (como os números
 * do `SceneGuideAnnotation`): acompanha a câmera sem tocar na cena 3D. Escolha de propósito:
 * texto dentro do WebGL pede textura por letra, some na foto da criação se esquecer de esconder e
 * entraria no `renderThumb`/`captureImage`; a camada em HTML nunca entra nas fotos nem na
 * exportação, e é `aria-hidden` (quem lê a casa em voz alta é o painel "Onde está").
 */
export class SceneGroundLabels {
  private readonly element: HTMLDivElement
  private enabled = false
  private table: { half: number; view: TurntableLabelView } | null = null
  constructor(private readonly canvas: HTMLCanvasElement) {
    this.element = canvas.ownerDocument.createElement('div')
    this.element.className = 'mld-ground-casas'
    this.element.setAttribute('aria-hidden', 'true')
    this.element.hidden = true
    canvas.parentElement?.append(this.element)
  }
  setEnabled(enabled: boolean) {
    this.enabled = enabled
    if (!enabled) this.element.hidden = true
  }
  /** A mesa presa do Explorador: os rótulos passam a ser os das casas dela (`null` = o chão). */
  setTable(table: { half: number; view: TurntableLabelView } | null) {
    this.table = table
    if (table) this.element.dataset.mesa = ''
    else delete this.element.dataset.mesa
  }
  draw(camera: Camera, target: Vector3) {
    if (!this.enabled) return
    const labels = this.table
      ? turntableCasaLabels(
          camera,
          this.table.half,
          this.table.view,
          this.canvas.clientWidth,
          this.canvas.clientHeight,
        )
      : groundCasaLabels(camera, target, this.canvas.clientWidth, this.canvas.clientHeight)
    this.element.hidden = labels.length === 0
    while (this.element.children.length > labels.length) this.element.lastElementChild?.remove()
    while (this.element.children.length < labels.length)
      this.element.append(this.canvas.ownerDocument.createElement('span'))
    labels.forEach((label, i) => {
      const span = this.element.children.item(i)
      if (!(span instanceof HTMLElement)) return
      if (span.textContent !== label.text) span.textContent = label.text
      span.dataset.eixo = label.eixo
      span.style.left = `${label.x}px`
      span.style.top = `${label.y}px`
    })
  }
  dispose() {
    this.element.remove()
  }
}
