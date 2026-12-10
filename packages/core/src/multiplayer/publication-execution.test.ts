import { expect, test } from 'bun:test'
import manifest from './fixtures/manifest.v1.json'
import { readPublicationExecution } from './publication-execution'

test('só a ausência do campo descreve legado individual; inválido não vira jogo mais barato', () => {
  expect(readPublicationExecution(undefined)).toEqual({
    version: 1,
    mode: 'individual',
    manifest: null,
  })
  expect(readPublicationExecution({ version: 1, mode: 'multiplayer', manifest })).toMatchObject({
    mode: 'multiplayer',
    manifest,
  })
  for (const value of [
    null,
    {},
    { version: 2, mode: 'individual', manifest: null },
    { version: 1, mode: 'individual', manifest },
    { version: 1, mode: 'multiplayer', manifest: null },
    { version: 1, mode: 'multiplayer', manifest: { ...manifest, protocolVersion: 2 } },
    { version: 1, mode: 'individual', manifest: null, allowed: true },
  ])
    expect(() => readPublicationExecution(value)).toThrow()
})
