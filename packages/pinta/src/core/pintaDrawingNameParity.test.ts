import { describe, expect, test } from 'bun:test'
import { pintaDrawingName } from '@sistemazero/core/parent-controls/guardian-studio-games'
import { normalizeAssetName } from './projectConfig'

/**
 * O nome novo que o responsável escolhe no Família passa pela régua do core (`pintaDrawingName`),
 * e o aparelho da criança renomeia pelo `normalizeAssetName` do Pinta. As duas têm de dar o MESMO
 * nome, senão o desenho ficaria com outro nome que o adulto viu na prévia.
 */
describe('o nome do desenho no Família e no Pinta', () => {
  for (const entrada of [
    'Meu Cenário Azul',
    'gato',
    'Dragão_do  Céu!!',
    'nave-2',
    '  Árvore  de  Natal ',
    'ÇÃO ÕES',
    'abc---def',
  ])
    test(entrada, () => {
      const doFamilia = pintaDrawingName(entrada)
      expect(doFamilia).toBe(normalizeAssetName(entrada))
      if (doFamilia) expect(normalizeAssetName(doFamilia)).toBe(doFamilia)
    })
})
