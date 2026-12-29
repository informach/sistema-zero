/**
 * Apresentação de quem hospeda no Turtle (MP-39): a camada da partida compartilhada, desenhada por
 * cima do desenho da criança e invisível ao Python.
 *
 * O anfitrião (a ponte do Multiplayer) manda lotes de operações idempotentes: cada objeto tem um id
 * local e a operação o cria ou substitui por inteiro, então aplicar o mesmo lote duas vezes não
 * duplica nada. O lote carrega a camada (`layer`): uma camada maior começa do zero, uma menor é de
 * uma ponte antiga e é ignorada. As coordenadas já vêm no espaço do canvas do Turtle (origem no
 * centro, y para baixo), convertidas pela ponte a partir do estado confirmado do kernel.
 *
 * O mesmo validador roda na página e no quadro isolado: nenhum dado do outro lado é aceito sem ele.
 */

export const TURTLE_PRESENTATION_VERSION = 1

export const TURTLE_PRESENTATION_LIMITS = Object.freeze({
  /** Operações por lote. */
  operations: 1024,
  /** Tamanho do lote serializado (caracteres de JSON). */
  batchChars: 262_144,
  /** Tartarugas, alvos e marcas da partida ao mesmo tempo (o teto de entidades do kernel). */
  sprites: 128,
  /** Linhas do desenho compartilhado. */
  strokes: 512,
  /** Pontos somados de todas as linhas: o orçamento do desenho da sessão. */
  strokePoints: 4096,
  hudLines: 4,
  hudChars: 80,
  noticeChars: 200,
  labelChars: 24,
  /** Maior coordenada aceita (pixels do canvas a partir do centro). */
  coordinate: 100_000,
  /** Maior id local. */
  id: 2 ** 31 - 1,
})

export type TurtlePresentationPoint = readonly [number, number]
export type TurtlePresentationShape = 'turtle' | 'circle' | 'square'

export type TurtlePresentationOperation =
  | {
      readonly op: 'sprite'
      readonly id: number
      readonly shape: TurtlePresentationShape
      readonly x: number
      readonly y: number
      /** Graus no sentido da tela do Turtle (0 = leste, positivo = anti-horário). */
      readonly heading: number
      /** Raio aproximado, em pixels. */
      readonly size: number
      readonly color: string
      readonly visible: boolean
      /** Anel em volta (dono ou escolha local); `null` sem anel. */
      readonly ring: string | null
      readonly label: string | null
    }
  | { readonly op: 'sprite-remove'; readonly id: number }
  | {
      readonly op: 'stroke'
      readonly id: number
      readonly color: string
      readonly width: number
      readonly points: readonly TurtlePresentationPoint[]
    }
  | { readonly op: 'stroke-remove'; readonly id: number }
  | { readonly op: 'hud'; readonly lines: readonly string[] }
  | { readonly op: 'notice'; readonly text: string | null }
  /** Câmera local desta tela: aproximação e centro (nunca vai ao kernel). */
  | { readonly op: 'view'; readonly zoom: 1 | 2; readonly x: number; readonly y: number }

export interface TurtlePresentationBatch {
  readonly version: typeof TURTLE_PRESENTATION_VERSION
  readonly layer: number
  readonly operations: readonly TurtlePresentationOperation[]
}

/** Uma tecla da partida que o quadro devolve ao anfitrião (sem repetição automática). */
export interface TurtlePresentationKey {
  readonly key: string
  readonly down: boolean
}

export class TurtlePresentationError extends Error {
  override readonly name = 'TurtlePresentationError'
}

const COLOR = /^#[0-9a-f]{6}$/i
const SHAPES: readonly TurtlePresentationShape[] = ['turtle', 'circle', 'square']
const KEY = /^[\x20-\x7e]{1,24}$/

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

function fail(message: string): never {
  throw new TurtlePresentationError(message)
}

/** Lê cada posição pelo índice: um buraco de lista esparsa chega como `undefined` e é recusado. */
function each<T>(list: readonly unknown[], read: (value: unknown) => T): T[] {
  const result: T[] = []
  for (let index = 0; index < list.length; index++) result.push(read(list[index]))
  return result
}

function keys(value: Record<string, unknown>, allowed: readonly string[]) {
  for (const key of Object.keys(value))
    if (!allowed.includes(key)) fail(`Campo desconhecido na apresentação: ${key.slice(0, 40)}.`)
}

function id(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > TURTLE_PRESENTATION_LIMITS.id
  )
    fail('Id de apresentação inválido.')
  return value
}

function coordinate(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    Math.abs(value) > TURTLE_PRESENTATION_LIMITS.coordinate
  )
    fail('Coordenada de apresentação inválida.')
  return value
}

function bounded(value: unknown, min: number, max: number, what: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
    fail(`${what} fora do limite.`)
  return value
}

function color(value: unknown): string {
  if (typeof value !== 'string' || !COLOR.test(value)) fail('Cor de apresentação inválida.')
  return value.toLowerCase()
}

/** Texto curto sem caracteres de controle (quebras de linha, tabulação e afins). */
function text(value: unknown, max: number): string {
  if (typeof value !== 'string' || value.length > max) fail('Texto de apresentação inválido.')
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)
    if (code < 0x20 || code === 0x7f) fail('Texto de apresentação inválido.')
  }
  return value
}

function operation(raw: unknown): TurtlePresentationOperation {
  if (!record(raw)) fail('Operação de apresentação inválida.')
  switch (raw.op) {
    case 'sprite': {
      keys(raw, [
        'op',
        'id',
        'shape',
        'x',
        'y',
        'heading',
        'size',
        'color',
        'visible',
        'ring',
        'label',
      ])
      if (!SHAPES.includes(raw.shape as TurtlePresentationShape))
        fail('Forma de apresentação inválida.')
      if (typeof raw.visible !== 'boolean') fail('Visibilidade de apresentação inválida.')
      return {
        op: 'sprite',
        id: id(raw.id),
        shape: raw.shape as TurtlePresentationShape,
        x: coordinate(raw.x),
        y: coordinate(raw.y),
        heading: bounded(raw.heading, -36_000, 36_000, 'Direção'),
        size: bounded(raw.size, 1, 64, 'Tamanho'),
        color: color(raw.color),
        visible: raw.visible,
        ring: raw.ring === null ? null : color(raw.ring),
        label: raw.label === null ? null : text(raw.label, TURTLE_PRESENTATION_LIMITS.labelChars),
      }
    }
    case 'sprite-remove':
    case 'stroke-remove':
      keys(raw, ['op', 'id'])
      return { op: raw.op, id: id(raw.id) }
    case 'stroke': {
      keys(raw, ['op', 'id', 'color', 'width', 'points'])
      if (
        !Array.isArray(raw.points) ||
        raw.points.length < 1 ||
        raw.points.length > TURTLE_PRESENTATION_LIMITS.strokePoints
      )
        fail('Linha de apresentação inválida.')
      const points = each(raw.points, (point): TurtlePresentationPoint => {
        if (!Array.isArray(point) || point.length !== 2) fail('Ponto de apresentação inválido.')
        return [coordinate(point[0]), coordinate(point[1])]
      })
      return {
        op: 'stroke',
        id: id(raw.id),
        color: color(raw.color),
        width: bounded(raw.width, 0.5, 20, 'Espessura'),
        points,
      }
    }
    case 'hud': {
      keys(raw, ['op', 'lines'])
      if (!Array.isArray(raw.lines) || raw.lines.length > TURTLE_PRESENTATION_LIMITS.hudLines)
        fail('Placar de apresentação inválido.')
      return {
        op: 'hud',
        lines: each(raw.lines, (line) => text(line, TURTLE_PRESENTATION_LIMITS.hudChars)),
      }
    }
    case 'notice':
      keys(raw, ['op', 'text'])
      return {
        op: 'notice',
        text: raw.text === null ? null : text(raw.text, TURTLE_PRESENTATION_LIMITS.noticeChars),
      }
    case 'view':
      keys(raw, ['op', 'zoom', 'x', 'y'])
      if (raw.zoom !== 1 && raw.zoom !== 2) fail('Aproximação de apresentação inválida.')
      return { op: 'view', zoom: raw.zoom, x: coordinate(raw.x), y: coordinate(raw.y) }
    default:
      return fail('Operação de apresentação desconhecida.')
  }
}

/** Valida um lote vindo do outro lado do canal (objeto ou JSON); lança se algo não cabe. */
export function readTurtlePresentationBatch(raw: unknown): TurtlePresentationBatch {
  let value = raw
  if (typeof raw === 'string') {
    if (raw.length > TURTLE_PRESENTATION_LIMITS.batchChars)
      fail('Lote de apresentação grande demais.')
    try {
      value = JSON.parse(raw)
    } catch {
      fail('Lote de apresentação ilegível.')
    }
  } else {
    let size = 0
    try {
      size = JSON.stringify(raw)?.length ?? 0
    } catch {
      fail('Lote de apresentação ilegível.')
    }
    if (size > TURTLE_PRESENTATION_LIMITS.batchChars) fail('Lote de apresentação grande demais.')
  }
  if (!record(value)) fail('Lote de apresentação inválido.')
  keys(value, ['version', 'layer', 'operations'])
  if (value.version !== TURTLE_PRESENTATION_VERSION)
    fail('Versão do lote de apresentação incompatível.')
  if (
    !Array.isArray(value.operations) ||
    value.operations.length > TURTLE_PRESENTATION_LIMITS.operations
  )
    fail('Lote de apresentação com operações demais.')
  return {
    version: TURTLE_PRESENTATION_VERSION,
    layer: id(value.layer),
    operations: each(value.operations, operation),
  }
}

/** Valida uma tecla devolvida pelo quadro. */
export function readTurtlePresentationKey(raw: unknown): TurtlePresentationKey | undefined {
  if (!record(raw) || typeof raw.down !== 'boolean') return
  if (typeof raw.key !== 'string' || !KEY.test(raw.key)) return
  return { key: raw.key, down: raw.down }
}
