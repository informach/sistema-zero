import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cenaReadyArtOfKind } from '@sistemazero/core/cena-art'
import { knownCourseModels } from '../../../core/knownCourseModels'
import { asset3DManifest } from '../../../core/project'
import { cenaReadyModelAssets, preloadPlayModels } from '../readyModels'
import { CENA_READY_MODELS } from '../readyModels.generated'
import { cenaStageShellSource } from '../runtimeStage'
import { cenaView3DSource } from '../runtimeView3D'

/**
 * Os personagens prontos da mesa 3D (23/12/2026). Mudou um modelo? `sh gerar.sh` em
 * `packages/studio/arte/cena-viva-mesa`.
 */
const GLB = join(import.meta.dir, '../../../../arte/cena-viva-mesa/glb')
const IDS = cenaReadyArtOfKind('character').map((art) => art.id)
const cena = (palco: '2d' | '3d', ...quem: string[]) =>
  `SZCenaViva.cena({\n  palco: "${palco}",\n  inicio: "pronta:praia",\n  elenco: [${quem
    .map((q) => `{ quem: "${q}", coluna: 1, linha: 1 }`)
    .join(', ')}],\n  roteiros: [],\n});`

function meshNames(bytes: Buffer): string[] {
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8')) as {
    nodes: { name?: string; mesh?: number }[]
  }
  return json.nodes.filter((node) => node.mesh !== undefined).map((node) => node.name ?? '')
}

describe('os personagens prontos da mesa 3D', () => {
  test('todo personagem pronto tem o seu modelo, e só eles', () => {
    expect(Object.keys(CENA_READY_MODELS).sort()).toEqual(IDS.map((id) => `pronta:${id}`).sort())
  })

  test.each(IDS)('%s: o modelo publicado é o do Blender, com os movimentos e as carinhas', (id) => {
    const bytes = readFileSync(join(GLB, `${id}.glb`))
    const entry = CENA_READY_MODELS[`pronta:${id}`]
    expect(entry?.sha).toBe(createHash('sha256').update(bytes).digest('hex'))
    expect(knownCourseModels()).toContain(entry?.sha ?? '')
    expect(entry?.clips).toEqual(['andar', 'parado', 'pular'])
    expect(bytes.length).toBeLessThan(260 * 1024)
    const names = meshNames(bytes)
    for (const cara of ['feliz', 'triste', 'bravo', 'surpreso'])
      expect(names).toContain(`cara-${cara}-${id}`)
    // O "Trocar pose" muda alguma coisa: uma malha do desenho 2 ou o rosto dele.
    expect(names.some((name) => /^(pose2|cara-outra)-/.test(name))).toBe(true)
  })

  test('só na mesa 3D e só os citados; o desenho da criança não vira modelo', () => {
    expect(cenaReadyModelAssets(cena('2d', 'pronta:gato'))).toEqual([])
    expect(cenaReadyModelAssets(undefined)).toEqual([])
    const names = cenaReadyModelAssets(cena('3d', 'pronta:gato', 'nave', 'pronta:estrela')).map(
      (asset) => asset.name,
    )
    expect(names.sort()).toEqual(['pronta:estrela', 'pronta:gato'])
  })

  test('o jogo montado leva o modelo inteiro, sem mexer nos materiais do projeto', async () => {
    const mine: never[] = []
    const models = await preloadPlayModels(mine, cena('3d', 'pronta:gato'))
    expect(mine).toEqual([])
    const manifest = asset3DManifest(models)
    expect(Object.keys(manifest)).toEqual(['pronta:gato'])
    expect(JSON.stringify(manifest['pronta:gato']).length).toBeGreaterThan(100_000)
  })

  test('a vista 3D não repete o nome de uma função do palco (as duas moram no mesmo escopo)', () => {
    const names = (source: string) =>
      [...source.matchAll(/^ {2}function (\w+)/gm)].map((match) => match[1] ?? '')
    const stage = new Set(names(cenaStageShellSource))
    expect(stage.has('animate')).toBe(true)
    expect(names(cenaView3DSource).filter((name) => stage.has(name))).toEqual([])
  })
})
