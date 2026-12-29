import { describe, expect, test } from 'bun:test'
import {
  PGZERO_PRESENTATION_LIMITS,
  PGZERO_PRESENTATION_VERSION,
  PgzeroPresentationError,
  readPgzeroPresentationBatch,
  readPgzeroPresentationInput,
} from './presentationProtocol'

const actor = (change: Record<string, unknown> = {}) => ({
  op: 'actor',
  id: 1,
  shape: 'box',
  x: 10,
  y: -20,
  w: 32,
  h: 24,
  angle: 0,
  color: '#22C55E',
  pattern: 'stripes',
  ring: null,
  label: 'Jogador 1',
  visible: true,
  image: 'images/nave.png',
  move: 'glide',
  ...change,
})
const batch = (operations: unknown[], change: Record<string, unknown> = {}) => ({
  version: PGZERO_PRESENTATION_VERSION,
  layer: 1,
  operations,
  ...change,
})
/** Uma lista com um buraco (posição nunca escrita), como um `new Array(n)` mal preenchido. */
function holed(...values: unknown[]) {
  const list: unknown[] = new Array(values.length + 1)
  for (const [index, value] of values.entries()) list[index] = value
  return list
}
const rejects = (raw: unknown) =>
  expect(() => readPgzeroPresentationBatch(raw)).toThrow(PgzeroPresentationError)

describe('lote da camada da partida no Pygame Zero', () => {
  test('lê todas as operações e normaliza as cores', () => {
    const read = readPgzeroPresentationBatch(
      batch([
        actor(),
        { op: 'actor-remove', id: 2 },
        { op: 'hud', lines: ['Pontos da família: 1'] },
        { op: 'notice', text: null },
        { op: 'view', zoom: 2, x: 4, y: -4 },
      ]),
    )
    expect(read.layer).toBe(1)
    expect(read.operations[0]).toMatchObject({ op: 'actor', color: '#22c55e', move: 'glide' })
    expect(read.operations).toHaveLength(5)
  })

  test('o mesmo lote em JSON é lido igual', () => {
    const raw = batch([actor()])
    expect(readPgzeroPresentationBatch(JSON.stringify(raw))).toEqual(
      readPgzeroPresentationBatch(raw),
    )
  })

  test('recusa versão, camada, campos e operações desconhecidos', () => {
    rejects(batch([], { version: 2 }))
    rejects(batch([], { layer: 0 }))
    rejects(batch([], { extra: true }))
    rejects(batch([{ op: 'stroke', id: 1 }]))
    rejects(batch([actor({ secret: 1 })]))
    rejects('{')
  })

  test('recusa números fora do limite e valores inválidos', () => {
    rejects(batch([actor({ x: Number.NaN })]))
    rejects(batch([actor({ y: PGZERO_PRESENTATION_LIMITS.coordinate + 1 })]))
    rejects(batch([actor({ w: 0 })]))
    rejects(batch([actor({ h: PGZERO_PRESENTATION_LIMITS.size + 1 })]))
    rejects(batch([actor({ angle: Number.POSITIVE_INFINITY })]))
    rejects(batch([actor({ id: 1.5 })]))
    rejects(batch([actor({ color: 'red' })]))
    rejects(batch([actor({ pattern: 'plaid' })]))
    rejects(batch([actor({ shape: 'turtle' })]))
    rejects(batch([actor({ move: 'warp' })]))
    rejects(batch([actor({ visible: 1 })]))
    rejects(batch([actor({ label: 'x'.repeat(PGZERO_PRESENTATION_LIMITS.labelChars + 1) })]))
    rejects(batch([actor({ label: 'linha\nquebrada' })]))
    rejects(batch([{ op: 'view', zoom: 3, x: 0, y: 0 }]))
  })

  test('a imagem é só um caminho do projeto, sem subir de pasta', () => {
    for (const image of ['images/nave.png', 'images/fase 1/x.png', 'nave.svg'])
      if (image.includes(' ')) rejects(batch([actor({ image })]))
      else expect(() => readPgzeroPresentationBatch(batch([actor({ image })]))).not.toThrow()
    for (const image of ['../segredo.png', 'images/../x.png', '/etc/x.png', 'images/x.exe', 7])
      rejects(batch([actor({ image })]))
  })

  test('recusa listas com buracos (operações e linhas do placar)', () => {
    rejects(batch(holed(actor())))
    rejects(batch([{ op: 'hud', lines: holed('a') }]))
  })

  test('recusa lotes grandes demais e com operações demais', () => {
    rejects(
      batch(
        new Array(PGZERO_PRESENTATION_LIMITS.operations + 1).fill({ op: 'notice', text: null }),
      ),
    )
    rejects(batch([{ op: 'notice', text: 'x'.repeat(PGZERO_PRESENTATION_LIMITS.noticeChars + 1) }]))
    rejects('x'.repeat(PGZERO_PRESENTATION_LIMITS.batchChars + 1))
    // 1000 operações cabem na contagem, mas não no tamanho (caminhos de imagem longos).
    const image = `images/${'a'.repeat(117)}.png`
    expect(image).toHaveLength(PGZERO_PRESENTATION_LIMITS.imageChars)
    rejects(batch(Array.from({ length: 1000 }, (_, i) => actor({ id: i + 1, image }))))
  })
})

describe('entrada devolvida pelo quadro', () => {
  test('tecla e ponteiro no formato exato', () => {
    expect(readPgzeroPresentationInput({ kind: 'key', key: 'ArrowUp', down: true })).toEqual({
      kind: 'key',
      key: 'ArrowUp',
      down: true,
    })
    expect(readPgzeroPresentationInput({ kind: 'pointer', x: -3, y: 4, down: false })).toEqual({
      kind: 'pointer',
      x: -3,
      y: 4,
      down: false,
    })
  })

  test('recusa o que não cabe', () => {
    for (const raw of [
      null,
      { kind: 'key', key: '', down: true },
      { kind: 'key', key: 'é', down: true },
      { kind: 'key', key: 'a', down: 'yes' },
      { kind: 'key', key: 'a', down: true, extra: 1 },
      { kind: 'pointer', x: Number.NaN, y: 0, down: true },
      { kind: 'pointer', x: 0, y: PGZERO_PRESENTATION_LIMITS.coordinate + 1, down: true },
      { kind: 'pointer', x: 0, y: 0, down: true, extra: 1 },
      { kind: 'wheel', down: true },
    ])
      expect(readPgzeroPresentationInput(raw)).toBeUndefined()
  })
})
