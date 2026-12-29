import { describe, expect, test } from 'bun:test'
import {
  buildProjectFromIR,
  unavailableJavaScriptStarterBlocksFromIR,
} from '../../../projects/projectFromIR'
import { isCenaScene } from '../ir'
import { CENA_STARTER_ACTOR } from '../stageGrid'
import { cenaVivaStarterAssets, cenaVivaStarterIR } from '../starter'
import { cenaVivaRuntimeVariant } from '../variant'

describe('a nova criação da Cena Viva (C7b-a)', () => {
  for (const [palco, variant] of [
    ['2d', ''],
    ['3d', '3d'],
  ] as const)
    test(`o palco ${palco} nasce nos dados do projeto, com o Zappy escolhido`, () => {
      const project = buildProjectFromIR('Meu projeto 1', cenaVivaStarterIR(palco), {
        assets: cenaVivaStarterAssets(palco),
      })
      // O Zappy é um material do projeto (a folha 2D ou o modelo 3D), citado pelo nome.
      expect((project.assets ?? []).map((asset) => asset.name)).toEqual([CENA_STARTER_ACTOR])
      expect(CENA_STARTER_ACTOR).toBe('zappy')
      expect(project.mode).toBe('blocks')
      expect(project.installedExtensions.map((extension) => extension.id)).toEqual(['cena-viva'])
      // O palco mora no serializador da extensão, fora dos blocos (nenhum chapéu ainda).
      expect(project.blocksState).toEqual({
        szCenaViva: {
          palco,
          inicio: 'pronta:praia',
          casas: [{ quem: CENA_STARTER_ACTOR, coluna: 1, linha: 2 }],
          escolhido: CENA_STARTER_ACTOR,
        },
        blocks: { languageVersion: 0, blocks: [] },
      })
      // O código e a variante do motor já saem do palco escolhido (a mesa 3D pede o three).
      const code = project.files['script.js']
      expect(code).toContain(`palco: "${palco}"`)
      expect(code).toContain('SZCenaViva.runProject(')
      expect(cenaVivaRuntimeVariant({ code })).toBe(variant)
      expect(unavailableJavaScriptStarterBlocksFromIR(cenaVivaStarterIR(palco), [])).toEqual([])
    })

  test('a entrada de criação confere também os programas de um modelo sem alterar a IR', () => {
    const starter = cenaVivaStarterIR('2d')
    const scene = starter.behavior.start.find(isCenaScene)
    if (!scene) throw new Error('O começo da Cena Viva precisa conter o palco.')
    scene.scripts.push({
      quando: 'comecar',
      quem: CENA_STARTER_ACTOR,
      com: [],
      body: [{ type: 'cv:command', method: 'pular', args: [] }],
    })
    const original = JSON.stringify(starter)

    expect(unavailableJavaScriptStarterBlocksFromIR(starter, [])).toEqual([
      'sz_frame_cv_comecar',
      'sz_cv_pular',
    ])
    expect(unavailableJavaScriptStarterBlocksFromIR(starter, ['sz_frame_cv_comecar'])).toEqual([
      'sz_cv_pular',
    ])
    expect(
      unavailableJavaScriptStarterBlocksFromIR(starter, ['sz_frame_cv_comecar', 'sz_cv_pular']),
    ).toEqual([])
    expect(unavailableJavaScriptStarterBlocksFromIR(starter, undefined)).toEqual([])
    expect(JSON.stringify(starter)).toBe(original)
  })
})
