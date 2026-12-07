import { describe, expect, test } from 'bun:test'
import { buildProjectFromIR } from '../../../projects/projectFromIR'
import { CENA_STARTER_ACTOR } from '../stageGrid'
import { cenaVivaStarterIR } from '../starter'
import { cenaVivaRuntimeVariant } from '../variant'

describe('a nova criação da Cena Viva (C7b-a)', () => {
  for (const [palco, variant] of [
    ['2d', ''],
    ['3d', '3d'],
  ] as const)
    test(`o palco ${palco} nasce nos dados do projeto, com o gato escolhido`, () => {
      const project = buildProjectFromIR('Meu projeto 1', cenaVivaStarterIR(palco))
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
    })
})
