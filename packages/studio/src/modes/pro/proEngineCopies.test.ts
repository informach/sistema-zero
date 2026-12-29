import { expect, test } from 'bun:test'
import {
  parseStudioBuildSubmission,
  verifyStudioBuildPlatformFiles,
} from '@sistemazero/core/studio/build-contract'
import {
  createStudioProRevision,
  parseStudioProRevision,
  studioProDigest,
  verifyStudioProPlatformFiles,
} from '@sistemazero/core/studio/pro-revision'
import { proMultiplayerCopyPaths } from './multiplayerDescriptor'
import {
  classifyProEngineCopy,
  currentProEngineCopies,
  currentProEngineVariantCopies,
  PRO_ENGINE_COPIES,
  PRO_ENGINE_EXTENSION_IDS,
  PRO_ENGINE_VARIANTS,
  type ProEngineInventory,
  proEngineCopyPath,
  proEngineRevisionFiles,
  proEngineUpdatePlan,
} from './proEngineCopies'

test('o motor de agora está no inventário das cópias publicadas (rode bun scripts/gen-pro-engine-copies.ts)', async () => {
  // Quando este teste falha, o motor 2D mudou: a cópia que a conversão escreve hoje precisa entrar
  // no inventário, senão o projeto convertido hoje não recebe o próximo motor.
  for (const id of PRO_ENGINE_EXTENSION_IDS) {
    const copies = await currentProEngineCopies(id)
    for (const variant of PRO_ENGINE_VARIANTS)
      expect(PRO_ENGINE_COPIES[id][variant]).toContain(await studioProDigest(copies[variant]))
  }
})

test('o inventário guarda só sha256, sem repetir dentro de uma variante', () => {
  for (const id of PRO_ENGINE_EXTENSION_IDS)
    for (const variant of PRO_ENGINE_VARIANTS) {
      const hashes = PRO_ENGINE_COPIES[id][variant]
      expect(hashes.length).toBeGreaterThan(0)
      for (const hash of hashes) expect(hash).toMatch(/^[0-9a-f]{64}$/)
      expect(new Set(hashes).size).toBe(hashes.length)
    }
})

test('a cópia é de agora, de uma versão publicada (na mesma variante) ou editada', async () => {
  const current = await currentProEngineCopies('game-2d-advanced')
  const older = `/* motor publicado antes */\n${current['sem-cenario-pinta']}`
  const known: ProEngineInventory = {
    'game-2d': { completo: [], 'sem-cenario-pinta': [] },
    'game-2d-advanced': { completo: [], 'sem-cenario-pinta': [await studioProDigest(older)] },
  }
  for (const variant of PRO_ENGINE_VARIANTS)
    expect(await classifyProEngineCopy('game-2d-advanced', current[variant], known)).toEqual({
      kind: 'current',
    })
  expect(await classifyProEngineCopy('game-2d-advanced', older, known)).toEqual({
    kind: 'known',
    variant: 'sem-cenario-pinta',
  })
  // Um espaço a mais já é edição; e o hash de outro motor não vale para este.
  expect(await classifyProEngineCopy('game-2d-advanced', `${older} `, known)).toEqual({
    kind: 'changed',
  })
  expect(await classifyProEngineCopy('game-2d', older, known)).toEqual({ kind: 'changed' })
  expect(
    await proEngineUpdatePlan(
      { [proEngineCopyPath('game-2d-advanced')]: { kind: 'file', content: older } },
      known,
    ),
  ).toEqual([
    {
      path: 'public/sz-ext/game-2d-advanced.js',
      extensionId: 'game-2d-advanced',
      variant: 'sem-cenario-pinta',
      before: older,
      content: current['sem-cenario-pinta'],
    },
  ])
})

for (const id of ['game-3d', 'game-3d-advanced', 'world-3d'] as const) {
  test(`a revisão e o build reconhecem só a cópia intacta de ${id} no caminho da conversão`, async () => {
    const path = proMultiplayerCopyPaths(id).engine
    const other = proMultiplayerCopyPaths(id === 'world-3d' ? 'game-3d' : 'world-3d').engine
    const platformFiles = await proEngineRevisionFiles([path, proEngineCopyPath('game-2d')])
    const variants = await currentProEngineVariantCopies(id)
    expect(variants.length).toBe(id === 'game-3d' ? 4 : 2)
    for (const { content } of variants) {
      const files = { 'index.html': '<canvas></canvas>', [path]: content }
      const source = {
        version: 1 as const,
        projectId: 'jogo-convertido',
        templateId: 'vanilla-vite',
        devScript: 'dev',
        files,
        directories: ['src', 'src/converted', 'src/converted/sz-ext'],
        assets: '{}',
        assetFiles: {},
      }
      expect((await verifyStudioProPlatformFiles(files, platformFiles)).get(path)).toBe(content)
      const revision = await createStudioProRevision(source, { platformFiles })
      expect((await parseStudioProRevision(JSON.parse(JSON.stringify(revision)))).hash).toBe(
        revision.hash,
      )
      const build = {
        executionId: 'lesson-1234567890abcdef',
        templateId: source.templateId,
        parentOrigin: 'https://kids.test',
        files,
      }
      const proof = await verifyStudioBuildPlatformFiles(build)
      expect(proof.get(path)).toBe(content)
      expect(parseStudioBuildSubmission(build, proof).files[path]).toBe(content)
      for (const changed of [{ [path]: `${content} ` }, { [other]: content }]) {
        const altered = { ...build, files: { 'index.html': '<canvas></canvas>', ...changed } }
        const rejected = await verifyStudioBuildPlatformFiles(altered)
        expect(rejected.size).toBe(0)
        if (id === 'world-3d') {
          expect(() => parseStudioBuildSubmission(altered, rejected)).toThrow('tamanho permitido')
          await expect(
            createStudioProRevision({ ...source, files: altered.files }, { platformFiles }),
          ).rejects.toThrow('limites de arquivos')
        }
      }
    }
  })
}
