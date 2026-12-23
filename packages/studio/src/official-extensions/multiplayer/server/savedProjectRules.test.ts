import { describe, expect, test } from 'bun:test'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import { familyProject } from '../../../../tests/multiplayer/fixtures'
import {
  pythonDocument,
  pythonParser,
} from '../../../python/extensions/multiplayer/__tests__/harness'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
import { pgzeroProjectSource } from '../adapters/__fixtures__/pgzero/rules'
import { turtleProjectSource } from '../adapters/__fixtures__/turtle/rules'
import { compileForLab } from '../editorHost/labCompile'
import { compileSavedMultiplayerProject } from './savedProjectRules'

const signal = () => new AbortController().signal

describe('regras do projeto salvo, compiladas no servidor (sala online, Etapa 6.4)', () => {
  test('o Jogo 2D salvo compila com o mesmo resultado do laboratório e o manifesto do servidor', async () => {
    const raw = familyProject('cooperative', 'game-2d')
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal())
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
    expect(result.manifest.kernelHash).toBe(COMMITTED_KERNEL_HASH)
    expect(result.manifest.engine).toMatchObject({ engineId: 'game-2d', language: 'javascript' })
    expect(result.manifest.minimumPlayers).toBe(2)
    expect(result.rules.entities.length).toBeGreaterThan(0)
    expect(result.declarationRules).toBeTruthy()
    expect(result.project.id).toBe(raw.id)
  })

  for (const engine of ['game-2d-advanced', 'game-3d', 'game-3d-advanced'] as const)
    test(`o ${engine} salvo compila no servidor com o mesmo resultado do laboratório`, async () => {
      const raw = familyProject('cooperative', engine)
      const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal())
      if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
      const lab = await compileForLab(
        await prepareEditableStudioProject(raw),
        COMMITTED_KERNEL_HASH,
        signal(),
      )
      expect(result.manifest.rulesHash).toBe(lab.rulesHash)
      expect(result.manifest.engine).toMatchObject({ engineId: engine, language: 'javascript' })
      expect(result.rules.entities.length).toBeGreaterThan(0)
    })

  test('o Mundo 3D ainda não abre sala online: o servidor recusa sem a foto do mundo', async () => {
    // A foto das colisões roda o código da criança e não pode rodar no processo das partidas
    // (plano principal); até haver um ambiente isolado para ela, a recusa é explícita.
    expect(
      await compileSavedMultiplayerProject(
        familyProject('cooperative', 'world-3d'),
        COMMITTED_KERNEL_HASH,
        signal(),
      ),
    ).toMatchObject({ ok: false, reason: 'rules' })
  })

  test('o Turtle salvo compila no servidor com o analisador confiável e o mesmo resultado do laboratório (MP-22)', async () => {
    const raw = pythonDocument(turtleProjectSource('cooperative'), 'python-turtle', 'bridge')
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal(), {
      pythonParser,
    })
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
      undefined,
      pythonParser,
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
    expect(result.manifest.engine).toMatchObject({ engineId: 'python-turtle', language: 'python' })
    expect(result.rules.entities.some((entity) => entity.owner === 'player')).toBe(true)
  })

  test('o Pygame Zero salvo compila no servidor com o analisador confiável e o mesmo resultado do laboratório', async () => {
    const raw = pythonDocument(pgzeroProjectSource('cooperative'), 'python-pgzero', 'bridge')
    const result = await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal(), {
      pythonParser,
    })
    if (!result.ok) throw new Error(`recusado: ${result.reason} ${result.detail ?? ''}`)
    const lab = await compileForLab(
      await prepareEditableStudioProject(raw),
      COMMITTED_KERNEL_HASH,
      signal(),
      undefined,
      pythonParser,
    )
    expect(result.manifest.rulesHash).toBe(lab.rulesHash)
    expect(result.manifest.engine).toMatchObject({
      engineId: 'python-pgzero',
      language: 'python',
      engineHash: 'a'.repeat(64),
    })
    expect(result.rules.entities.map((entity) => entity.id)).toEqual(['nave', 'estrela', 'perigo'])
  })

  test('o Pygame Zero sem o analisador no servidor ou sem distribuição aprovada não abre sala', async () => {
    const raw = pythonDocument(pgzeroProjectSource('cooperative'), 'python-pgzero', 'bridge')
    expect(
      await compileSavedMultiplayerProject(raw, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({
      ok: false,
      reason: 'python',
    })
    // Uma distribuição fora do formato não passa nem pelo saneamento do documento.
    const withoutDistribution = { ...raw, runtime: { ...raw.runtime, manifestSha256: 'b' } }
    expect(
      await compileSavedMultiplayerProject(withoutDistribution, COMMITTED_KERNEL_HASH, signal(), {
        pythonParser,
      }),
    ).toMatchObject({ ok: false, reason: 'document' })
  })

  test('sem o analisador no servidor, com erro de sintaxe ou noutro motor Python, a sala não abre', async () => {
    const turtle = pythonDocument(turtleProjectSource('cooperative'), 'python-turtle', 'bridge')
    // O serviço sem o Python configurado recusa como antes (`ADAPTER_UNSUPPORTED`).
    expect(
      await compileSavedMultiplayerProject(turtle, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({ ok: false, reason: 'python' })
    const broken = pythonDocument(
      `${turtleProjectSource('cooperative')}\ndef quebrado(:\n`,
      'python-turtle',
      'bridge',
    )
    expect(
      await compileSavedMultiplayerProject(broken, COMMITTED_KERNEL_HASH, signal(), {
        pythonParser,
      }),
    ).toMatchObject({ ok: false, reason: 'rules' })
    const pygame = pythonDocument(turtleProjectSource('cooperative'), 'python-pygame', 'bridge')
    expect(
      await compileSavedMultiplayerProject(pygame, COMMITTED_KERNEL_HASH, signal(), {
        pythonParser,
      }),
    ).toMatchObject({ ok: false, reason: 'python' })
  })

  test('documento que não abre, Python, motor sem porta e regras quebradas são recusados com o motivo', async () => {
    expect(
      await compileSavedMultiplayerProject({ id: 'x' }, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({ ok: false, reason: 'document' })
    const python = { ...familyProject('cooperative', 'game-2d'), programmingLanguage: 'python' }
    expect((await compileSavedMultiplayerProject(python, COMMITTED_KERNEL_HASH, signal())).ok).toBe(
      false,
    )
    const withoutMultiplayer = familyProject('cooperative', 'game-2d')
    withoutMultiplayer.installedExtensions = withoutMultiplayer.installedExtensions.filter(
      (extension) => extension.id !== 'multiplayer',
    )
    expect(
      await compileSavedMultiplayerProject(withoutMultiplayer, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({ ok: false, reason: 'engine' })
    const broken = familyProject('cooperative', 'game-2d')
    broken.files['script.js'] =
      `const declare = mp.rules.action;\n${broken.files['script.js']}\ndeclare({});`
    expect(
      await compileSavedMultiplayerProject(broken, COMMITTED_KERNEL_HASH, signal()),
    ).toMatchObject({ ok: false, reason: 'rules' })
  })

  test('a entrada de servidor carrega e compila num processo sem DOM', async () => {
    const run = Bun.spawn(
      [
        process.execPath,
        '--no-env-file',
        '-e',
        'const m=await import("@sistemazero/studio/multiplayer-saved-project");console.log(JSON.stringify({compile:typeof m.compileSavedMultiplayerProject,dom:typeof globalThis.document}))',
      ],
      { stdout: 'pipe', stderr: 'pipe' },
    )
    expect(await run.exited).toBe(0)
    expect(JSON.parse(await new Response(run.stdout).text())).toEqual({
      compile: 'function',
      dom: 'undefined',
    })
  })
})
