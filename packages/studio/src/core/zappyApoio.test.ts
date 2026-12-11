import { expect, test } from 'bun:test'
import { ZAPPY_MARK_KEY } from '../blockly/zappyMark'
import { contarMarcasDoZappy, ZAPPY_MARK_DATA_KEY } from './zappyApoio'

test('conta os blocos com a marca do Zappy em qualquer lugar do estado salvo', () => {
  const marca = JSON.stringify({ szZappy: true, szAssembler: 'x' })
  const estado = {
    blocks: {
      blocks: [
        {
          type: 'sz_on_start',
          id: 'a',
          next: {
            block: {
              type: 'sz_js_if',
              id: 'b',
              data: marca,
              inputs: { C: { block: { type: 'x', id: 'c', data: marca } } },
            },
          },
        },
        { type: 'y', id: 'd', data: 'texto livre' },
        { type: 'z', id: 'e', data: JSON.stringify({ szZappy: false }) },
      ],
    },
  }
  expect(contarMarcasDoZappy(estado)).toBe(2)
  expect(contarMarcasDoZappy(null)).toBe(0)
})

test('a chave é a mesma da marca do Construtor', () => {
  expect(ZAPPY_MARK_DATA_KEY).toBe(ZAPPY_MARK_KEY)
})
