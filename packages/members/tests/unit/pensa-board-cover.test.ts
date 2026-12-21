import { expect, test } from 'bun:test'
import { type PensaBoardDocument, pensaBoardNode, pensaBoardThumb } from '@sistemazero/core/pensa'
import { pensaBoardSavedLook } from '../../src/infrastructure/persistence/drizzle/pensa-board.repository'

// A capa do quadro da Faísca (galeria do Pensa da Faísca, 19/12/2026): com `cover`, o quadro da
// Faísca guarda a capa no lugar da miniatura desenhada; fora da Faísca, a capa é ignorada.

const COVER = 'data:image/webp;base64,UklGRg=='
const REQUEST = '11111111-2222-4333-8444-555555555555'

function faisca(): PensaBoardDocument {
  const groups = ['quem', 'onde', 'primeiro', 'depois', 'final'].map((slot, index) => ({
    ...pensaBoardNode('group', 40 + index * 100, 40),
    text: slot,
    labels: [`faisca:${slot}`],
  }))
  return { version: 1, title: 'O sapo', nodes: groups, links: [] } as PensaBoardDocument
}

function solto(): PensaBoardDocument {
  return {
    version: 1,
    title: 'Ideias',
    nodes: [{ ...pensaBoardNode('text', 40, 40), text: 'oi' }],
    links: [],
  } as PensaBoardDocument
}

test('o quadro da Faísca com capa guarda a capa', () => {
  const look = pensaBoardSavedLook({
    requestId: REQUEST,
    baseRevision: 0,
    document: faisca(),
    cover: COVER,
  })
  expect(look.thumb).toBe(COVER)
  expect(look.faisca).not.toBeNull()
})

test('sem capa, ou fora da Faísca, fica a miniatura desenhada', () => {
  const semCapa = pensaBoardSavedLook({ requestId: REQUEST, baseRevision: 0, document: faisca() })
  expect(semCapa.thumb).toBe(pensaBoardThumb(faisca()))
  const fora = pensaBoardSavedLook({
    requestId: REQUEST,
    baseRevision: 0,
    document: solto(),
    cover: COVER,
  })
  expect(fora.faisca).toBeNull()
  expect(fora.thumb).toBe(pensaBoardThumb(solto()))
})
