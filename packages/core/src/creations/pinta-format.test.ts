import { afterEach, beforeEach, expect, test } from 'bun:test'
import {
  ARQUITETO_FORMATO,
  CONSTRUTOR_FORMATO,
  INVENTOR_FORMATO,
  VISIONARIO_FORMATO,
} from './named-versions'
import {
  isPintaConstrutorVectorKind,
  isPintaVersionedKind,
  PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION,
  PINTA_INVENTOR_VECTOR_WRITE_FORMAT_VERSION,
  PINTA_MAP_WRITE_FORMAT_VERSION,
  PINTA_MAX_READ_FORMAT_VERSION,
  PINTA_VECTOR_WRITE_FORMAT_VERSION,
  PINTA_VISIONARIO_VECTOR_WRITE_FORMAT_VERSION,
  pintaCanReadFormatVersion,
  pintaCanWriteNativeSchema,
  pintaInventoryFloor,
  pintaInventoryFloorConfirmed,
  pintaWriteFormatVersion,
} from './pinta-format'

const publicado = CONSTRUTOR_FORMATO.grava
const inventorPublicado = INVENTOR_FORMATO.grava
const arquitetoPublicado = ARQUITETO_FORMATO.grava
const visionarioPublicado = VISIONARIO_FORMATO.grava
// Os casos do Construtor medem o formato dele sozinho: os do Inventor, do Arquiteto e do Visionário
// ficam no passo A.
beforeEach(() => {
  INVENTOR_FORMATO.grava = false
  ARQUITETO_FORMATO.grava = false
  VISIONARIO_FORMATO.grava = false
})
afterEach(() => {
  CONSTRUTOR_FORMATO.grava = publicado
  INVENTOR_FORMATO.grava = inventorPublicado
  ARQUITETO_FORMATO.grava = arquitetoPublicado
  VISIONARIO_FORMATO.grava = visionarioPublicado
})

test('o piso das dependências preserva formatos futuros e separa a capacidade de leitura da escrita do item', () => {
  for (const kind of ['tilemap', 'tileset', 'vector-tileset', 'map-set']) {
    expect(pintaInventoryFloor('pinta', kind, 6)).toBe(1)
    expect(pintaInventoryFloor('pinta', kind, 7)).toBe(7)
    expect(pintaInventoryFloor('pinta', kind, 99)).toBe(99)
    expect(pintaInventoryFloorConfirmed('pinta', kind, 99, 7)).toBe(false)
    expect(pintaInventoryFloorConfirmed('pinta', kind, 99, 99)).toBe(true)
  }
  expect(pintaInventoryFloor('pinta', 'sprite', 99)).toBe(1)
  expect(pintaInventoryFloor('lesson-pinta', 'tilemap', 99)).toBe(1)
  expect(pintaInventoryFloorConfirmed('pinta', 'sprite', 1, 7, 7)).toBe(true)
  expect(pintaInventoryFloorConfirmed('pinta', 'sprite', 1, 99, 7)).toBe(false)
  expect(pintaInventoryFloorConfirmed('pinta', 'sprite', 1, undefined)).toBe(true)
})
test('o gravador B admite os documentos nativos conhecidos e recusa o próximo formato', () => {
  for (const kind of ['tilemap', 'tileset', 'vector-tileset', 'map-set']) {
    const declared = pintaWriteFormatVersion(kind)
    for (let schema = 0; schema <= 7; schema++)
      expect(pintaCanWriteNativeSchema(schema, declared)).toBe(true)
    expect(pintaCanWriteNativeSchema(8, declared)).toBe(false)
    expect(pintaCanReadFormatVersion(declared)).toBe(true)
  }
})

test('o rollout só do leitor nunca envia documento 6 declarando nuvem 4', () => {
  expect(pintaCanWriteNativeSchema(6, 4)).toBe(false)
  expect(pintaCanWriteNativeSchema(6, 5)).toBe(true)
  expect(pintaCanWriteNativeSchema(5, 3)).toBe(false)
  expect(pintaCanWriteNativeSchema(5, 4)).toBe(true)
  expect(pintaCanWriteNativeSchema(4, 3)).toBe(true)
  expect(pintaCanWriteNativeSchema(0, 1)).toBe(true)
  for (const schema of [-1, 1.5, NaN, 7]) expect(pintaCanWriteNativeSchema(schema, 5)).toBe(false)
})

test('a versão declarada depende só do tipo do desenho', () => {
  for (const kind of ['tilemap', 'tileset', 'vector-tileset', 'map-set']) {
    expect(isPintaVersionedKind(kind)).toBe(true)
    expect(pintaWriteFormatVersion(kind)).toBe(PINTA_MAP_WRITE_FORMAT_VERSION)
  }
  for (const grava of [false, true]) {
    CONSTRUTOR_FORMATO.grava = grava
    for (const kind of ['sprite', 'background', 'pixel-sprite', 'palette-library', 'deleted', ''])
      expect(pintaWriteFormatVersion(kind)).toBe(1)
  }
})

test('Construtor, passo A: o personagem e o cenário vetoriais continuam declarando 1', () => {
  CONSTRUTOR_FORMATO.grava = false
  for (const kind of ['vector-sprite', 'vector-background']) {
    expect(isPintaConstrutorVectorKind(kind)).toBe(true)
    expect(isPintaVersionedKind(kind)).toBe(false)
    expect(pintaWriteFormatVersion(kind)).toBe(1)
  }
  // O leitor do passo A já aceita o que o passo B vai declarar.
  expect(pintaCanReadFormatVersion(PINTA_VECTOR_WRITE_FORMAT_VERSION)).toBe(true)
})

test('Construtor, passo B: só o personagem e o cenário vetoriais declaram a versão nova', () => {
  CONSTRUTOR_FORMATO.grava = true
  for (const kind of ['vector-sprite', 'vector-background'])
    expect(pintaWriteFormatVersion(kind)).toBe(PINTA_VECTOR_WRITE_FORMAT_VERSION)
  for (const kind of ['tilemap', 'tileset', 'vector-tileset', 'map-set'])
    expect(pintaWriteFormatVersion(kind)).toBe(PINTA_MAP_WRITE_FORMAT_VERSION)
  expect(isPintaConstrutorVectorKind('vector-tileset')).toBe(false)
  // A cliente antiga declara 1 para estes tipos: o servidor a recusa sobre um item em 2.
  expect(PINTA_VECTOR_WRITE_FORMAT_VERSION).toBeGreaterThan(1)
  // O carimbo 1 dos campos novos cabe em qualquer declaração.
  expect(pintaCanWriteNativeSchema(1, PINTA_VECTOR_WRITE_FORMAT_VERSION)).toBe(true)
  expect(pintaCanWriteNativeSchema(1, 1)).toBe(true)
})

test('nunca se declara uma versão que este código não lê', () => {
  expect(PINTA_MAP_WRITE_FORMAT_VERSION).toBeLessThanOrEqual(PINTA_MAX_READ_FORMAT_VERSION)
  expect(PINTA_MAP_WRITE_FORMAT_VERSION).toBeGreaterThanOrEqual(1)
  expect(PINTA_VECTOR_WRITE_FORMAT_VERSION).toBeLessThanOrEqual(PINTA_MAX_READ_FORMAT_VERSION)
  for (const grava of [false, true]) {
    CONSTRUTOR_FORMATO.grava = grava
    for (const kind of ['vector-sprite', 'vector-background', 'tilemap', 'pixel-sprite'])
      expect(pintaCanReadFormatVersion(pintaWriteFormatVersion(kind))).toBe(true)
  }
})

test('a declaração atual protege documentos nativos 5 do cliente completo que declara 3', () => {
  expect(PINTA_MAX_READ_FORMAT_VERSION).toBeGreaterThanOrEqual(4)
  for (const kind of ['tilemap', 'map-set', 'tileset', 'vector-tileset']) {
    expect(pintaWriteFormatVersion(kind)).toBe(6)
    expect(3 >= pintaWriteFormatVersion(kind)).toBe(false)
  }
  expect(pintaCanReadFormatVersion(4)).toBe(true)
  expect(pintaCanReadFormatVersion(PINTA_MAX_READ_FORMAT_VERSION + 1)).toBe(false)
})

test('o gravador completo supera o cliente intermediário que só entende camadas', () => {
  const intermediateMaxRead = 2,
    intermediateWrite = 2
  for (const kind of ['tilemap', 'tileset', 'vector-tileset', 'map-set']) {
    const current = pintaWriteFormatVersion(kind)
    expect(current).toBeGreaterThan(intermediateMaxRead)
    // A reserva/remoção do Members exige declaração >= versão já guardada.
    expect(intermediateWrite >= current).toBe(false)
  }
})

test('item sem versão conta como 1; acima do teto não é lido', () => {
  expect(pintaCanReadFormatVersion(undefined)).toBe(true)
  expect(pintaCanReadFormatVersion(null)).toBe(true)
  expect(pintaCanReadFormatVersion(1)).toBe(true)
  expect(pintaCanReadFormatVersion(PINTA_MAX_READ_FORMAT_VERSION)).toBe(true)
  expect(pintaCanReadFormatVersion(PINTA_MAX_READ_FORMAT_VERSION + 1)).toBe(false)
})

test('os números de hoje estão travados: mudar é seguir o procedimento do pinta-format.ts', () => {
  // Fase B separada do leitor A (leitura 6 / escrita 4), que permanece o alvo do rollback.
  // A declaração por tipo admite todos os documentos conhecidos, sem alterar seus codecs.
  expect(PINTA_MAX_READ_FORMAT_VERSION).toBeGreaterThanOrEqual(PINTA_MAP_WRITE_FORMAT_VERSION)
  expect({
    leitura: PINTA_MAX_READ_FORMAT_VERSION as number,
    escrita: PINTA_MAP_WRITE_FORMAT_VERSION as number,
  }).toEqual({ leitura: 6, escrita: 6 })
  // Construtor: escada própria do personagem e do cenário vetoriais (passo B do rollout).
  expect(PINTA_VECTOR_WRITE_FORMAT_VERSION as number).toBe(2)
  expect(pintaCanReadFormatVersion(PINTA_MAP_WRITE_FORMAT_VERSION)).toBe(true)
})

test('Inventor, passo A: nada declara 3; passo B: só o personagem e o cenário vetoriais', () => {
  const publicadoInventor = INVENTOR_FORMATO.grava
  try {
    CONSTRUTOR_FORMATO.grava = true
    INVENTOR_FORMATO.grava = false
    for (const kind of ['vector-sprite', 'vector-background'])
      expect(pintaWriteFormatVersion(kind)).toBe(PINTA_VECTOR_WRITE_FORMAT_VERSION)
    // O leitor do passo A já aceita o que o passo B vai declarar.
    expect(pintaCanReadFormatVersion(PINTA_INVENTOR_VECTOR_WRITE_FORMAT_VERSION)).toBe(true)
    INVENTOR_FORMATO.grava = true
    for (const kind of ['vector-sprite', 'vector-background'])
      expect(pintaWriteFormatVersion(kind)).toBe(PINTA_INVENTOR_VECTOR_WRITE_FORMAT_VERSION)
    for (const kind of ['tilemap', 'tileset', 'vector-tileset', 'map-set'])
      expect(pintaWriteFormatVersion(kind)).toBe(PINTA_MAP_WRITE_FORMAT_VERSION)
    for (const kind of ['pixel-sprite', 'sprite', '']) expect(pintaWriteFormatVersion(kind)).toBe(1)
    // A cliente do Construtor declara 2: o servidor a recusa sobre um item em 3.
    expect(PINTA_INVENTOR_VECTOR_WRITE_FORMAT_VERSION).toBeGreaterThan(
      PINTA_VECTOR_WRITE_FORMAT_VERSION,
    )
    expect(PINTA_INVENTOR_VECTOR_WRITE_FORMAT_VERSION).toBeLessThanOrEqual(
      PINTA_MAX_READ_FORMAT_VERSION,
    )
  } finally {
    INVENTOR_FORMATO.grava = publicadoInventor
  }
})

test('Arquiteto, passo A: declara o que já declarava; passo B: 4 só no personagem e no cenário vetoriais', () => {
  CONSTRUTOR_FORMATO.grava = true
  INVENTOR_FORMATO.grava = true
  ARQUITETO_FORMATO.grava = false
  for (const kind of ['vector-sprite', 'vector-background'])
    expect(pintaWriteFormatVersion(kind)).toBe(PINTA_INVENTOR_VECTOR_WRITE_FORMAT_VERSION)
  // O leitor do passo A já aceita o que o passo B vai declarar.
  expect(pintaCanReadFormatVersion(PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION)).toBe(true)
  ARQUITETO_FORMATO.grava = true
  for (const kind of ['vector-sprite', 'vector-background'])
    expect(pintaWriteFormatVersion(kind)).toBe(PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION)
  for (const kind of ['tilemap', 'tileset', 'vector-tileset', 'map-set'])
    expect(pintaWriteFormatVersion(kind)).toBe(PINTA_MAP_WRITE_FORMAT_VERSION)
  for (const kind of ['pixel-sprite', 'pixel-background', 'sprite', ''])
    expect(pintaWriteFormatVersion(kind)).toBe(1)
  // A cliente do Inventor declara 3: o servidor a recusa sobre um item em 4.
  expect(PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION as number).toBe(4)
  expect(PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION).toBeGreaterThan(
    PINTA_INVENTOR_VECTOR_WRITE_FORMAT_VERSION,
  )
  expect(PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION).toBeLessThanOrEqual(
    PINTA_MAX_READ_FORMAT_VERSION,
  )
})

test('Visionário, passo A: declara o que o Arquiteto declarava; passo B: 5 só no personagem e no cenário vetoriais', () => {
  CONSTRUTOR_FORMATO.grava = true
  INVENTOR_FORMATO.grava = true
  ARQUITETO_FORMATO.grava = true
  VISIONARIO_FORMATO.grava = false
  for (const kind of ['vector-sprite', 'vector-background'])
    expect(pintaWriteFormatVersion(kind)).toBe(PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION)
  // O leitor do passo A já aceita o que o passo B vai declarar.
  expect(pintaCanReadFormatVersion(PINTA_VISIONARIO_VECTOR_WRITE_FORMAT_VERSION)).toBe(true)
  VISIONARIO_FORMATO.grava = true
  for (const kind of ['vector-sprite', 'vector-background'])
    expect(pintaWriteFormatVersion(kind)).toBe(PINTA_VISIONARIO_VECTOR_WRITE_FORMAT_VERSION)
  for (const kind of ['tilemap', 'tileset', 'vector-tileset', 'map-set'])
    expect(pintaWriteFormatVersion(kind)).toBe(PINTA_MAP_WRITE_FORMAT_VERSION)
  for (const kind of ['pixel-sprite', 'pixel-background', 'sprite', ''])
    expect(pintaWriteFormatVersion(kind)).toBe(1)
  // A cliente do Arquiteto declara 4: o servidor a recusa sobre um item em 5.
  expect(PINTA_VISIONARIO_VECTOR_WRITE_FORMAT_VERSION as number).toBe(5)
  expect(PINTA_VISIONARIO_VECTOR_WRITE_FORMAT_VERSION).toBeGreaterThan(
    PINTA_ARQUITETO_VECTOR_WRITE_FORMAT_VERSION,
  )
  // A última vaga abaixo do teto de leitura (6): a próxima faixa decide antes de subir.
  expect(PINTA_VISIONARIO_VECTOR_WRITE_FORMAT_VERSION).toBe(PINTA_MAX_READ_FORMAT_VERSION - 1)
})
