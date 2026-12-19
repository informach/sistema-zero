import { describe, expect, test } from 'bun:test'
import { moldaModelName } from '@sistemazero/core/parent-controls/guardian-studio-games'
import { normalizeAssetName } from './names'

/**
 * O nome novo que o responsável escolhe no Família passa pela régua do core (`moldaModelName`), e o
 * aparelho da criança renomeia pelo `normalizeAssetName` do Molda. As duas têm de dar o MESMO nome,
 * senão o modelo ficaria com outro nome que o adulto viu na prévia.
 */
describe('o nome do modelo no Família e no Molda', () => {
  for (const entrada of [
    'Minha Nave Azul',
    'casa',
    'Dragão_do  Céu!!',
    'robo-2',
    '  Árvore  de  Natal ',
    'ÇÃO ÕES',
    'abc---def',
  ])
    test(entrada, () => {
      const doFamilia = moldaModelName(entrada)
      expect(doFamilia).toBe(normalizeAssetName(entrada))
      if (doFamilia) expect(normalizeAssetName(doFamilia)).toBe(doFamilia)
    })

  test('o nome comprido: o Família corta em 48 e o Molda aceita o cortado como está', () => {
    const entrada = `${'a'.repeat(47)} b c`
    // O Molda recusa acima do teto; o servidor só guarda o nome já cortado pela régua do core.
    expect(normalizeAssetName(entrada)).toBe(null)
    const doFamilia = moldaModelName(entrada)
    expect(doFamilia?.length).toBe(47)
    expect(normalizeAssetName(doFamilia ?? '')).toBe(doFamilia)
  })
})
