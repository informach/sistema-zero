import { describe, expect, test } from 'bun:test'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import { familyProject } from '../../../../tests/multiplayer/fixtures'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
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
