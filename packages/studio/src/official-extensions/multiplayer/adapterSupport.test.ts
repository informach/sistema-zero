import { describe, expect, test } from 'bun:test'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { type EngineId, MULTIPLAYER_ENGINE_LANGUAGES } from '@sistemazero/core/multiplayer'
import {
  formatAdapterSupport,
  writeAdapterSupport,
} from '../../../tests/multiplayer/adapterSupportManifest'
import committed from './adapter-support.json'
import {
  ADAPTER_SUPPORT_MODES,
  AdapterSupportError,
  homologatedModes,
  isEngineHomologated,
  readAdapterSupport,
} from './adapterSupport'
import { labSupport } from './editorHost/labInputs'

const ENGINES = Object.keys(MULTIPLAYER_ENGINE_LANGUAGES) as EngineId[]
const entry = { evidence: 'a'.repeat(64), artifacts: { kernel: 'b'.repeat(64) } }
const full = { cooperative: entry, 'turn-based': entry, 'competitive-action': entry }
const project = (engine: EngineId) => ({
  kind: 'classic',
  programmingLanguage: MULTIPLAYER_ENGINE_LANGUAGES[engine],
  installedExtensions: [{ id: engine }, { id: 'multiplayer' }],
})

describe('adapter-support.json: o catálogo só expõe o homologado (MP-33)', () => {
  test('o manifesto do repositório homologa os dez motores nos três modos do navegador', () => {
    const support = readAdapterSupport(committed)
    for (const engine of ENGINES) {
      expect(homologatedModes(engine, support)).toEqual([...ADAPTER_SUPPORT_MODES])
      expect(isEngineHomologated(engine)).toBe(true)
      expect(labSupport(project(engine))).toEqual({ ok: true, engineId: engine })
    }
  })

  test('um motor sem os três modos homologados não abre o laboratório nem a sala', () => {
    const partial = readAdapterSupport({
      formatVersion: 1,
      engines: {
        'game-2d': { browser: full },
        'python-pygame': { browser: { cooperative: entry, 'turn-based': entry } },
      },
    })
    expect(labSupport(project('game-2d'), partial)).toEqual({ ok: true, engineId: 'game-2d' })
    expect(labSupport(project('game-3d'), partial)).toEqual({ ok: false, code: 'engine' })
    expect(labSupport(project('python-pygame'), partial)).toEqual({ ok: false, code: 'python' })
    expect(homologatedModes('python-pygame', partial)).toEqual(['cooperative', 'turn-based'])
  })

  test('um manifesto que não se reconhece falha fechado: nenhum motor abre', () => {
    for (const unknown of [
      { formatVersion: 2, engines: { 'game-2d': { browser: full } } },
      null,
      [],
      { engines: {} },
    ])
      expect(() => readAdapterSupport(unknown)).toThrow(AdapterSupportError)
    expect(() => readAdapterSupport({ formatVersion: 2, engines: {} })).toThrow(
      'não é de uma versão conhecida',
    )
    for (const invalid of [
      { formatVersion: 1, engines: {}, extra: true },
      { formatVersion: 1, engines: { 'game-2d': { browser: full, pro: full } } },
      { formatVersion: 1, engines: { 'game-2d': { browser: { hibrido: entry } } } },
      { formatVersion: 1, engines: { 'game-2d': { browser: { cooperative: { evidence: 'x' } } } } },
    ])
      expect(() => readAdapterSupport(invalid)).toThrow(AdapterSupportError)
    for (const engine of ENGINES) {
      expect(isEngineHomologated(engine, null)).toBe(false)
      expect(labSupport(project(engine), null).ok).toBe(false)
    }
  })

  test('o gerador não sobrescreve um manifesto de outra versão', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'sz-adapter-support-'))
    try {
      const path = join(directory, 'adapter-support.json')
      const future = `${JSON.stringify({ formatVersion: 2, engines: {} })}\n`
      await writeFile(path, future)
      const support = readAdapterSupport({
        formatVersion: 1,
        engines: { 'game-2d': { browser: full } },
      })
      await expect(writeAdapterSupport(path, support)).rejects.toThrow('não o sobrescreve')
      expect(await readFile(path, 'utf8')).toBe(future)
      // Da mesma versão, o gerador grava de novo.
      await writeFile(
        path,
        formatAdapterSupport(readAdapterSupport({ formatVersion: 1, engines: {} })),
      )
      await writeAdapterSupport(path, support)
      expect(JSON.parse(await readFile(path, 'utf8'))).toEqual(support)
    } finally {
      await rm(directory, { recursive: true, force: true })
    }
  })
})
