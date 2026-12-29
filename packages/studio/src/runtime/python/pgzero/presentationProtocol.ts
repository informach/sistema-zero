/**
 * Apresentação de quem hospeda no Pygame Zero (MP-40): a camada da partida compartilhada, desenhada
 * numa superfície própria por cima da tela do jogo da criança e invisível ao Python.
 *
 * O anfitrião (a ponte do Multiplayer) manda lotes de operações idempotentes: cada objeto tem um id
 * local e a operação o cria ou substitui por inteiro, então aplicar o mesmo lote duas vezes não
 * duplica nada. O lote carrega a camada (`layer`): uma camada maior começa do zero, uma menor é de
 * uma ponte antiga e é ignorada. As coordenadas já vêm em pixels do jogo, com a origem no centro da
 * tela e o y para baixo, convertidas pela ponte a partir do estado do kernel. A mesma camada serve
 * ao pygame-ce e ao Raylib 2D (MP-41 e MP-42); no Raylib 3D (MP-43) o ator traz também `z` e as
 * coordenadas são as do mundo do jogo (unidades, y para cima), que a tela projeta com a câmera dele.
 *
 * O tamanho de cada ator vem do collider declarado nas regras, nunca de uma imagem: a imagem é só
 * aparência, usada quando o jogo da criança já a carregou, e muda nada de posição ou regra.
 *
 * O mesmo validador roda na página e no quadro isolado: nenhum dado do outro lado é aceito sem ele.
 */

export const PGZERO_PRESENTATION_VERSION = 1

export const PGZERO_PRESENTATION_LIMITS = Object.freeze({
  /** Operações por lote. */
  operations: 1024,
  /** Tamanho do lote serializado (caracteres de JSON). */
  batchChars: 262_144,
  /** Atores da partida ao mesmo tempo (o teto de entidades do kernel). */
  actors: 128,
  hudLines: 4,
  hudChars: 80,
  noticeChars: 200,
  labelChars: 24,
  imageChars: 128,
  /** Maior coordenada aceita (pixels do jogo a partir do centro). */
  coordinate: 100_000,
  /** Maior lado de um ator, em pixels do jogo. */
  size: 2048,
  /** Maior id local. */
  id: 2 ** 31 - 1,
})

/** O menor lado de um ator no mundo 3D do Raylib (unidades do mundo). */
export const PGZERO_PRESENTATION_MIN_WORLD_SIZE = 0.01

export type PgzeroPresentationShape = 'box' | 'circle'
/** Um padrão por vaga: a cor nunca é o único jeito de reconhecer quem é quem. */
export type PgzeroPresentationPattern = 'solid' | 'stripes' | 'dots' | 'checks'
/** `glide`: a pose mostrada desliza até a nova (só na tela); `snap`: pula (teleporte, respawn). */
export type PgzeroPresentationMove = 'glide' | 'snap'

export type PgzeroPresentationOperation =
  | {
      readonly op: 'actor'
      readonly id: number
      readonly shape: PgzeroPresentationShape
      readonly x: number
      readonly y: number
      /** Só no Raylib 3D: a terceira coordenada do mundo (a camada projeta com a câmera do jogo). */
      readonly z?: number
      /**
       * Largura e altura do collider (no círculo, as duas são o diâmetro): pixels do jogo; no Raylib
       * 3D, unidades do mundo (a partir de `PGZERO_PRESENTATION_MIN_WORLD_SIZE`).
       */
      readonly w: number
      readonly h: number
      /** Graus no sentido anti-horário da tela, como `Actor.angle`. */
      readonly angle: number
      readonly color: string
      readonly pattern: PgzeroPresentationPattern
      /** Anel em volta (o próprio ator); `null` sem anel. */
      readonly ring: string | null
      readonly label: string | null
      readonly visible: boolean
      /** Imagem do projeto (`images/nave.png`); só aparece se o jogo da criança já a carregou. */
      readonly image: string | null
      readonly move: PgzeroPresentationMove
    }
  | { readonly op: 'actor-remove'; readonly id: number }
  | { readonly op: 'hud'; readonly lines: readonly string[] }
  | { readonly op: 'notice'; readonly text: string | null }
  /** Câmera local desta tela: aproximação e centro (nunca vai ao kernel). */
  | { readonly op: 'view'; readonly zoom: 1 | 2; readonly x: number; readonly y: number }

export interface PgzeroPresentationBatch {
  readonly version: typeof PGZERO_PRESENTATION_VERSION
  readonly layer: number
  readonly operations: readonly PgzeroPresentationOperation[]
}

/**
 * O que a tela devolve ao anfitrião: uma tecla (sem repetição automática) ou o toque/ponteiro, em
 * pixels do jogo a partir do centro (`down: false` é soltar).
 */
export type PgzeroPresentationInput =
  | { readonly kind: 'key'; readonly key: string; readonly down: boolean }
  | { readonly kind: 'pointer'; readonly x: number; readonly y: number; readonly down: boolean }

export class PgzeroPresentationError extends Error {
  override readonly name = 'PgzeroPresentationError'
}

const COLOR = /^#[0-9a-f]{6}$/i
const SHAPES: readonly PgzeroPresentationShape[] = ['box', 'circle']
const PATTERNS: readonly PgzeroPresentationPattern[] = ['solid', 'stripes', 'dots', 'checks']
const MOVES: readonly PgzeroPresentationMove[] = ['glide', 'snap']
const KEY = /^[\x20-\x7e]{1,24}$/
/** Caminho de imagem do projeto: pastas e nome simples, sem subir de pasta. */
const IMAGE = /^(?!.*\.\.)[A-Za-z0-9_-][A-Za-z0-9_./-]*\.(png|gif|jpe?g|bmp|svg)$/i

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

function fail(message: string): never {
  throw new PgzeroPresentationError(message)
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
    value > PGZERO_PRESENTATION_LIMITS.id
  )
    fail('Id de apresentação inválido.')
  return value
}

function coordinate(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    Math.abs(value) > PGZERO_PRESENTATION_LIMITS.coordinate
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

function oneOf<T extends string>(value: unknown, options: readonly T[], what: string): T {
  if (!options.includes(value as T)) fail(`${what} de apresentação inválido.`)
  return value as T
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

function image(value: unknown): string | null {
  if (value === null) return null
  if (
    typeof value !== 'string' ||
    value.length > PGZERO_PRESENTATION_LIMITS.imageChars ||
    !IMAGE.test(value)
  )
    fail('Imagem de apresentação inválida.')
  return value
}

function operation(raw: unknown): PgzeroPresentationOperation {
  if (!record(raw)) fail('Operação de apresentação inválida.')
  switch (raw.op) {
    case 'actor': {
      keys(raw, [
        'op',
        'id',
        'shape',
        'x',
        'y',
        'z',
        'w',
        'h',
        'angle',
        'color',
        'pattern',
        'ring',
        'label',
        'visible',
        'image',
        'move',
      ])
      if (typeof raw.visible !== 'boolean') fail('Visibilidade de apresentação inválida.')
      // No mundo 3D o tamanho é em unidades (meia unidade é um tamanho comum); na tela, em pixels.
      const minimum = raw.z === undefined ? 1 : PGZERO_PRESENTATION_MIN_WORLD_SIZE
      return {
        op: 'actor',
        id: id(raw.id),
        shape: oneOf(raw.shape, SHAPES, 'Formato'),
        x: coordinate(raw.x),
        y: coordinate(raw.y),
        ...(raw.z === undefined ? {} : { z: coordinate(raw.z) }),
        w: bounded(raw.w, minimum, PGZERO_PRESENTATION_LIMITS.size, 'Largura'),
        h: bounded(raw.h, minimum, PGZERO_PRESENTATION_LIMITS.size, 'Altura'),
        angle: bounded(raw.angle, -36_000, 36_000, 'Ângulo'),
        color: color(raw.color),
        pattern: oneOf(raw.pattern, PATTERNS, 'Padrão'),
        ring: raw.ring === null ? null : color(raw.ring),
        label: raw.label === null ? null : text(raw.label, PGZERO_PRESENTATION_LIMITS.labelChars),
        visible: raw.visible,
        image: image(raw.image),
        move: oneOf(raw.move, MOVES, 'Movimento'),
      }
    }
    case 'actor-remove':
      keys(raw, ['op', 'id'])
      return { op: 'actor-remove', id: id(raw.id) }
    case 'hud': {
      keys(raw, ['op', 'lines'])
      if (!Array.isArray(raw.lines) || raw.lines.length > PGZERO_PRESENTATION_LIMITS.hudLines)
        fail('Placar de apresentação inválido.')
      return {
        op: 'hud',
        lines: each(raw.lines, (line) => text(line, PGZERO_PRESENTATION_LIMITS.hudChars)),
      }
    }
    case 'notice':
      keys(raw, ['op', 'text'])
      return {
        op: 'notice',
        text: raw.text === null ? null : text(raw.text, PGZERO_PRESENTATION_LIMITS.noticeChars),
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
export function readPgzeroPresentationBatch(raw: unknown): PgzeroPresentationBatch {
  let value = raw
  if (typeof raw === 'string') {
    if (raw.length > PGZERO_PRESENTATION_LIMITS.batchChars)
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
    if (size > PGZERO_PRESENTATION_LIMITS.batchChars) fail('Lote de apresentação grande demais.')
  }
  if (!record(value)) fail('Lote de apresentação inválido.')
  keys(value, ['version', 'layer', 'operations'])
  if (value.version !== PGZERO_PRESENTATION_VERSION)
    fail('Versão do lote de apresentação incompatível.')
  if (
    !Array.isArray(value.operations) ||
    value.operations.length > PGZERO_PRESENTATION_LIMITS.operations
  )
    fail('Lote de apresentação com operações demais.')
  return {
    version: PGZERO_PRESENTATION_VERSION,
    layer: id(value.layer),
    operations: each(value.operations, operation),
  }
}

/**
 * Se uma tecla cabe no protocolo (ASCII visível, até 24 caracteres). A tela só manda o que cabe:
 * uma tecla como `ç` seria recusada do outro lado e derrubaria a execução.
 */
export function isPgzeroPresentationKey(key: string) {
  return KEY.test(key)
}

/** Se um caminho de imagem cabe no protocolo (do projeto, sem subir de pasta). */
export function isPgzeroPresentationImage(path: string) {
  return path.length <= PGZERO_PRESENTATION_LIMITS.imageChars && IMAGE.test(path)
}

/** Se um texto cabe no protocolo: até `max` caracteres e sem caracteres de controle. */
export function isPgzeroPresentationText(value: string, max: number) {
  try {
    text(value, max)
    return true
  } catch {
    return false
  }
}

/** Valida uma entrada devolvida pelo quadro; `undefined` para qualquer coisa fora do formato. */
export function readPgzeroPresentationInput(raw: unknown): PgzeroPresentationInput | undefined {
  if (!record(raw) || typeof raw.down !== 'boolean') return
  if (raw.kind === 'key') {
    if (Object.keys(raw).length !== 3) return
    if (typeof raw.key !== 'string' || !KEY.test(raw.key)) return
    return { kind: 'key', key: raw.key, down: raw.down }
  }
  if (raw.kind === 'pointer') {
    if (Object.keys(raw).length !== 4) return
    for (const value of [raw.x, raw.y])
      if (
        typeof value !== 'number' ||
        !Number.isFinite(value) ||
        Math.abs(value) > PGZERO_PRESENTATION_LIMITS.coordinate
      )
        return
    return { kind: 'pointer', x: raw.x as number, y: raw.y as number, down: raw.down }
  }
}
