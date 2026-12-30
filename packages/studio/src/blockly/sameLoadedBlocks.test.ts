import { expect, test } from 'bun:test'
import { jsonStringify, sameLoadedBlocks } from './jsonPlainCopy'

test('abrir a cópia da conta com chaves ordenadas não é uma edição', () => {
  const saved = { blocks: [{ fields: { H: 480, W: 800 }, id: 'a', x: 16 }, { id: 'b' }] }
  const opened = { blocks: [{ x: 16, id: 'a', fields: { W: 800, H: 480 } }, { id: 'b' }] }
  const same = () => sameLoadedBlocks(saved, opened, jsonStringify(opened)!)
  expect(jsonStringify(opened)).not.toBe(jsonStringify(saved))
  expect(same()).toBe(true)
  opened.blocks[0]!.fields!.W = 720
  expect(same()).toBe(false)
  opened.blocks[0]!.fields!.W = 800
  opened.blocks[0]!.x = 17
  expect(same()).toBe(false)
  opened.blocks[0]!.x = 16
  opened.blocks.reverse()
  expect(same()).toBe(false)
})
