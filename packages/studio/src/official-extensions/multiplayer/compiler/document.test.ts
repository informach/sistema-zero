import { describe, expect, test } from 'bun:test'
import type { EngineDescriptor } from '@sistemazero/core/multiplayer'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import { familyProject, familyProjectFormat2 } from '../../../../tests/multiplayer/fixtures'
import { readCompilerDocument } from './document'
import { compilationMatchesProject, compileMultiplayerProject } from './index'

/** Descritor de teste: o inventário aprovado é do host confiável, não daqui. */
const descriptor: EngineDescriptor = {
  engineId: 'game-2d',
  language: 'javascript',
  engineVersion: '1.0.0',
  adapterVersion: '1.0.0',
  engineHash: 'b'.repeat(64),
  protocolVersion: 1,
}
const services = {
  pythonParser: {
    parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
  },
}
const compile = (project: unknown) =>
  compileMultiplayerProject(
    { project, descriptor, kernelHash: COMMITTED_KERNEL_HASH, minimumPlayers: 2 },
    services,
  )

describe('o documento que o compilador lê: o formato 3 e o JavaScript do formato 2', () => {
  test('hoje o JavaScript do formato 2 compila as mesmas regras do formato 3, sem mudar a entrada', async () => {
    const raw = familyProjectFormat2('cooperative', 'game-2d')
    const before = JSON.stringify(raw)
    const result = await compile(raw)
    if (!result.ok) throw new Error(JSON.stringify(result.diagnostics))
    const current = await compile(familyProject('cooperative', 'game-2d'))
    if (!current.ok) throw new Error(JSON.stringify(current.diagnostics))
    expect(result.manifest.rulesHash).toBe(current.manifest.rulesHash)
    expect(JSON.stringify(raw)).toBe(before)
    // A porta da publicação confere o mesmo documento com o mesmo leitor.
    expect(await compilationMatchesProject(result, raw, descriptor, COMMITTED_KERNEL_HASH, 2)).toBe(
      true,
    )
    expect(
      await compilationMatchesProject(
        result,
        { ...raw, files: { ...raw.files, 'script.js': `${raw.files['script.js']}\n// outro` } },
        descriptor,
        COMMITTED_KERNEL_HASH,
        2,
      ),
    ).toBe(false)
  })

  test('a linguagem e o tipo ausentes valem JavaScript e clássico; o resto segue como veio', () => {
    const raw = familyProjectFormat2('cooperative', 'game-2d')
    const read = readCompilerDocument(raw)
    expect(read).toMatchObject({ programmingLanguage: 'javascript', kind: 'classic' })
    expect(JSON.parse(JSON.stringify(read))).toEqual({
      ...raw,
      programmingLanguage: 'javascript',
      kind: 'classic',
    })
    expect('runtime' in read).toBe(false)
  })

  test('o formato 2 com ambiente, Python, extensão repetida ou Código sem árvore é recusado', async () => {
    const base = familyProjectFormat2('cooperative', 'game-2d')
    for (const raw of [
      { ...base, programmingLanguage: 'python' },
      {
        ...base,
        runtime: { profileId: 'javascript-web', releaseId: 'x', manifestSha256: 'a'.repeat(64) },
      },
      { ...base, python: { entrypoint: 'main.py' } },
      { ...base, installedExtensions: [...base.installedExtensions, base.installedExtensions[0]] },
      { ...base, kind: 'pro' },
      { ...base, files: { ...base.files, 'main.py': '' } },
    ]) {
      const before = JSON.stringify(raw)
      expect(() => readCompilerDocument(raw)).toThrow()
      const result = await compile(raw)
      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.diagnostics[0]?.code).toBe('RULES_INVALID')
      expect(JSON.stringify(raw)).toBe(before)
    }
  })

  test('o formato 3 continua com o leitor do formato 3, e outros formatos são recusados', () => {
    const current = familyProject('cooperative', 'game-2d')
    expect(JSON.parse(JSON.stringify(readCompilerDocument(current)))).toEqual(current)
    for (const formatVersion of [1, 4, undefined])
      expect(() =>
        readCompilerDocument({ ...familyProjectFormat2('cooperative', 'game-2d'), formatVersion }),
      ).toThrow()
  })
})
