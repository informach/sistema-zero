import { describe, expect, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CreatorToolPreference } from '@sistemazero/core/creator-tools'
import { SERVER_BLOCK_CATALOG } from '@sistemazero/studio/server-catalog'
import { autoRunInStudio, studioPresentationForTier } from '../src/lib/studio-presentation'
import { studioTierCoversRemix } from '../src/lib/studio-tier'
import { studioTierFromTools } from '../src/server/studio-unlocks'
import { learnerToolsFixture, staffToolsFixture } from './fixtures/learner-tools'

function blockFor(extension: string): string {
  const entry = SERVER_BLOCK_CATALOG.find((block) => block.extension === extension)
  if (!entry) throw new Error(`Extensão não encontrada no catálogo: ${extension}`)
  return entry.type
}

function tierFor(band: AgeBand, extensions: readonly string[]) {
  return studioTierFromTools(
    learnerToolsFixture(['studio', 'bridge'], { band }),
    extensions.map(blockFor),
  )
}

const advanced: CreatorToolPreference = {
  presetRef: { id: 'studio-inventor-advanced', version: 1 },
  detail: 'initial',
}

describe('Estúdio L0: oferta, direitos e projetos são camadas separadas', () => {
  test('a faixa reduz a oferta, mas preserva a conquista e o direito de retomar/remixar', () => {
    const tier = tierFor('faisca', ['cena-viva', 'game-2d', 'game-2d-advanced'])
    const before = JSON.stringify(tier)
    const presentation = studioPresentationForTier(tier)!
    expect(tier.presentationPolicy).toEqual({ band: 'faisca', catalog: 'earned' })
    expect(presentation.offeredIds).toEqual(['cena-viva'])
    expect(presentation.initialIds).toEqual(['cena-viva'])
    expect(tier.allowedExtensions).toContain('game-2d-advanced')
    expect(studioTierCoversRemix(tier, { pro: false, extensions: ['game-2d-advanced'] })).toBe(true)
    const projectRequirements = Object.freeze(['game-2d-advanced'])
    const reopened = studioPresentationForTier(tier, null, projectRequirements)!
    expect(reopened.visibleIds).toContain('game-2d-advanced')
    expect(reopened.offeredIds).not.toContain('game-2d-advanced')
    expect(reopened.requiredButDeniedIds).toEqual([])
    expect(projectRequirements).toEqual(['game-2d-advanced'])
    expect(JSON.stringify(tier)).toBe(before)
  })

  test('conquista sem oferta e oferta sem conquista nunca criam uma autorização', () => {
    const onlyHidden = tierFor('faisca', ['game-3d-advanced'])
    expect(studioPresentationForTier(onlyHidden)?.offeredIds).toEqual([])
    const none = tierFor('inventor', [])
    const presentation = studioPresentationForTier(none, advanced, ['game-2d-advanced'])!
    expect(presentation.offeredIds).toEqual([])
    expect(presentation.visibleIds).toEqual([])
    expect(presentation.requiredButDeniedIds).toEqual(['game-2d-advanced'])
    expect(none.hasPalette).toBe(false)
    expect(studioTierCoversRemix(none, { pro: false, extensions: ['game-2d-advanced'] })).toBe(
      false,
    )
  })

  test('a faixa adapta a entrada automaticamente, ignorando escolhas antigas de apresentação', () => {
    const tier = tierFor('inventor', ['game-2d', 'game-3d', 'game-2d-advanced', 'game-3d-advanced'])
    const expanded = studioPresentationForTier(tier, {
      presetRef: { id: 'studio-inventor-entry', version: 1 },
      detail: 'expanded',
    })!
    expect(expanded.initialIds).toEqual(['game-2d'])
    expect(expanded.visibleIds).toEqual(['game-2d'])
    const promoted = studioPresentationForTier(tier, advanced)!
    expect(promoted.initialIds).toEqual(['game-2d'])
    expect(promoted.authorizedIds).toEqual(expanded.authorizedIds)
    expect(promoted.moreIds).toContain('game-2d-advanced')
    expect(advanced.presetRef.version).toBe(1)
  })

  test('sugestão de aprofundar sem conquista mantém a entrada disponível', () => {
    const tier = tierFor('inventor', ['game-2d'])
    expect(studioPresentationForTier(tier, advanced)?.initialIds).toEqual(['game-2d'])
  })

  test('trocar a faixa troca a apresentação sem regravar uma preferência antiga', () => {
    const tier = tierFor('inventor', ['cena-viva', 'game-2d', 'game-3d'])
    const previous: CreatorToolPreference = {
      presetRef: { id: 'studio-faisca-entry', version: 1 },
      detail: 'expanded',
      supports: { largeControls: true },
    }
    const before = JSON.stringify(previous)
    const result = studioPresentationForTier(tier, previous)!
    expect(result.initialIds).toEqual(['game-2d'])
    expect(result.supports.largeControls).toBe(true)
    expect(result.detail).toBe('initial')
    expect(JSON.stringify(previous)).toBe(before)
  })

  test('equipe e hosts legados conservam a apresentação anterior sem bypass de capacidades', () => {
    expect(studioPresentationForTier(studioTierFromTools(staffToolsFixture(), []))).toBeUndefined()
    const { presentationPolicy: _policy, ...legacy } = tierFor('construtor', ['game-2d'])
    expect(studioPresentationForTier(legacy)).toBeUndefined()
    const denied = studioTierFromTools(learnerToolsFixture([], { band: 'inventor' }), [
      blockFor('game-2d'),
    ])
    studioPresentationForTier(denied, advanced)
    expect(denied.freeStudio).toBe(false)
    expect(denied.bridge).toBe(false)
    expect(denied.pro).toBe(false)
  })

  test('conquistas Python não entram na matriz de extensões JavaScript', () => {
    const tier = studioTierFromTools(learnerToolsFixture(['studio'], { band: 'explorador' }), [
      'sz_py_print',
    ])
    expect(tier.hasPalette).toBe(true)
    expect(tier.allowBlocks).toEqual([])
    expect(studioPresentationForTier(tier)?.offeredIds).toEqual([])
  })
})

test('Realizador é o Estúdio original: sem recorte da faixa (18/12/2026)', () => {
  // A ferramenta original não tem apresentação por faixa: quem limita as extensões é o
  // `allowedExtensions` do tier, como antes da personalização.
  const tier = tierFor('realizador', ['game-2d', 'game-3d', 'game-2d-advanced'])
  expect(studioPresentationForTier(tier)).toBeUndefined()
  expect(studioPresentationForTier(tier, { detail: 'expanded' } as never)).toBeUndefined()
})

test('a prévia da equipe aguarda as quatro telas em vez de rodar mp.* no player individual', () => {
  const game = { installedExtensions: [{ id: 'game-2d' }, { id: 'multiplayer' }] }
  expect(autoRunInStudio(true, game)).toBe(false)
  expect(autoRunInStudio(true, { ...game, programmingLanguage: 'javascript' })).toBe(false)
  expect(autoRunInStudio(false, game)).toBe(true)
  expect(autoRunInStudio(true, { installedExtensions: [{ id: 'world-3d' }] })).toBe(true)
  expect(autoRunInStudio(true, { ...game, programmingLanguage: 'python' })).toBe(true)
})
