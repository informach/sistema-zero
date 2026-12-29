import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { z } from 'zod'
import { canonicalJson } from '../../core/src/creations/content-fingerprint'
import {
  parsePrivateStateShape,
  parsePublicStateShape,
  parseRulesArtifactShape,
  RULES_SCHEMA_HASH,
} from '../src/bindings'

const fixtures = resolve(import.meta.dir, 'fixtures')
const cases = z
  .array(
    z.strictObject({
      id: z.string(),
      root: z.enum(['RulesArtifact', 'PublicState', 'PrivateState']),
      valid: z.boolean(),
      value: z.unknown(),
    }),
  )
  .min(20)
  .parse(JSON.parse(await readFile(resolve(fixtures, 'rule-wire-corpus.json'), 'utf8')))
const parsers = {
  RulesArtifact: parseRulesArtifactShape,
  PublicState: parsePublicStateShape,
  PrivateState: parsePrivateStateShape,
}
for (const item of cases)
  test(`wire compartilhado: ${item.id}`, () =>
    expect(parsers[item.root](item.value).ok).toBe(item.valid))

test('hash dos bindings corresponde aos dois schemas donos', async () => {
  const docs = await Promise.all(
    ['rules', 'abi'].map(async (name) =>
      JSON.parse(await readFile(resolve(import.meta.dir, `../schema/${name}.json`), 'utf8')),
    ),
  )
  expect(RULES_SCHEMA_HASH).toBe(createHash('sha256').update(canonicalJson(docs)).digest('hex'))
})
test('rejeita instância executável, símbolo, metadado oculto e número não finito', () => {
  const shape = { version: 1, tick: 0, revision: 0, playerSlot: 1, seatEpoch: 1, entities: [] }
  expect(parsePrivateStateShape({ ...shape, tick: Number.NaN }).ok).toBe(false)
  expect(parsePrivateStateShape({ ...shape, tick: Infinity }).ok).toBe(false)
  expect(parsePrivateStateShape({ ...shape, [Symbol('hidden')]: 1 }).ok).toBe(false)
  const hidden = { ...shape }
  Object.defineProperty(hidden, 'secret', { value: 1 })
  expect(parsePrivateStateShape(hidden).ok).toBe(false)
  expect(parsePrivateStateShape(new Date()).ok).toBe(false)
})
test('o grafo do schema público não inclui escopo nem valores do servidor', async () => {
  const document = z
    .object({ $defs: z.record(z.string(), z.unknown()) })
    .parse(JSON.parse(await readFile(resolve(import.meta.dir, '../schema/abi.json'), 'utf8')))
  const rules = z
    .object({ $defs: z.record(z.string(), z.unknown()) })
    .parse(JSON.parse(await readFile(resolve(import.meta.dir, '../schema/rules.json'), 'utf8')))
  const definitions = { ...rules.$defs, ...document.$defs },
    seen = new Set<string>()
  function walk(value: unknown) {
    if (Array.isArray(value)) {
      for (const child of value) walk(child)
      return
    }
    if (!value || typeof value !== 'object') return
    for (const [key, child] of Object.entries(value)) {
      expect(key).not.toBe('server')
      if (key === '$ref' && typeof child === 'string') {
        const name = child.split('/').at(-1)
        if (!name || seen.has(name)) continue
        seen.add(name)
        expect(name).not.toBe('FieldScope')
        walk(definitions[name])
      } else {
        expect(child).not.toBe('server')
        walk(child)
      }
    }
  }
  walk(document.$defs.PublicState)
  expect(seen.has('EntityStateView')).toBe(true)
})
