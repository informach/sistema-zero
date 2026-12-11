import { expect, test } from 'bun:test'
import {
  APOIO_JANELA_MS,
  blocosDoZappy,
  idsDosBlocos,
  lerApoio,
  marcarSugestaoDoZappy,
  usarSugestaoDoZappy,
} from './zappyApoio'

test('o bloco do tipo apontado, logo depois, é apoio do Zappy uma vez só', () => {
  marcarSugestaoDoZappy('sz_js_if', 1000)
  expect(usarSugestaoDoZappy('sz_val_number', 1001)).toBe(false)
  expect(usarSugestaoDoZappy('sz_js_if', 1002)).toBe(true)
  expect(usarSugestaoDoZappy('sz_js_if', 1003)).toBe(false)
  marcarSugestaoDoZappy('sz_js_if', 0)
  expect(usarSugestaoDoZappy('sz_js_if', APOIO_JANELA_MS + 1)).toBe(false)
})

test('os créditos contam só os marcados que continuam no projeto', () => {
  const estado = {
    blocks: {
      blocks: [
        {
          type: 'sz_on_start',
          id: 'a',
          next: {
            block: { type: 'sz_js_if', id: 'b', inputs: { C: { block: { type: 'x', id: 'c' } } } },
          },
        },
      ],
    },
  }
  expect([...idsDosBlocos(estado)].sort()).toEqual(['a', 'b', 'c'])
  expect(blocosDoZappy(lerApoio('["b","sumiu","c"]'), estado)).toBe(2)
  expect(lerApoio('não é json')).toEqual([])
})
