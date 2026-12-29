import { expect, test } from 'bun:test'
import { parseShowcaseAuthorship } from '../src/lib/showcase-authorship'

test('a autoria do formulário passa só no formato certo; o resto vira sem autoria', () => {
  expect(
    parseShowcaseAuthorship(JSON.stringify({ decision: 'Pulo por tempo', zappy: 'ideias' })),
  ).toEqual({
    decision: 'Pulo por tempo',
    zappy: 'ideias',
  })
  expect(parseShowcaseAuthorship(null)).toBeUndefined()
  // `null` (texto): a criança apagou a autoria do post.
  expect(parseShowcaseAuthorship('null')).toBeNull()
  expect(parseShowcaseAuthorship('{nao é json')).toBeUndefined()
  expect(parseShowcaseAuthorship(JSON.stringify({ zappy: 'tudo' }))).toBeUndefined()
  expect(parseShowcaseAuthorship(JSON.stringify({ decision: 'x', autor: 'outra' }))).toBeUndefined()
  expect(parseShowcaseAuthorship(JSON.stringify({ credits: 'x'.repeat(401) }))).toBeUndefined()
})
