import { describe, expect, test } from 'bun:test'
import { learnerToolsView } from './learner-tools'
import {
  type CreatorPresentationInput,
  type CreatorPresentationPreset,
  CreatorResourceSelectionSchema,
  type CreatorToolPreference,
  CreatorToolPreferencePatchSchema,
  CreatorToolPreferenceSchema,
  CreatorToolPreferencesSchema,
  readCreatorToolPreferences,
  resolveCreatorPresentation,
  safeCreatorPresentationPreset,
  selectCreatorResourceIds,
  withCreatorToolPreference,
} from './presentation'
import {
  creatorPresentationPresetForBand,
  creatorPresentationPresetsForBand,
  resolveStudioExtensionPresentation,
  STUDIO_PRESENTATION_EXTENSION_IDS,
} from './presentation-presets'

const ENTRY: CreatorPresentationPreset = {
  schemaVersion: 1,
  ref: { id: 'studio-test-entry', version: 1 },
  tool: 'studio',
  initialResources: { mode: 'only', ids: ['basic'] },
  defaultSupports: { words: true, narration: true },
}
const ADVANCED: CreatorPresentationPreset = {
  ...ENTRY,
  ref: { id: 'studio-test-advanced', version: 1 },
  replacements: [{ from: 'basic', to: 'advanced' }],
}
const preference = (
  presetRef = ENTRY.ref,
  detail: CreatorToolPreference['detail'] = 'initial',
): CreatorToolPreference => ({ presetRef, detail })
const input = (overrides: Partial<CreatorPresentationInput> = {}): CreatorPresentationInput => ({
  tool: 'studio',
  authorizedIds: ['basic', 'advanced', 'legacy'],
  offer: { mode: 'only', ids: ['basic', 'advanced'] },
  presets: [ENTRY, ADVANCED],
  fallbackPreset: ENTRY,
  ...overrides,
})

describe('L0: seleções explícitas, sem o vazio ambíguo dos editores', () => {
  test('all, none e only vazio têm sentidos distintos e a lista respeita a ordem editorial', () => {
    const available = ['brush', 'line', 'layers', 'brush']
    expect(selectCreatorResourceIds(available, { mode: 'all' })).toEqual([
      'brush',
      'line',
      'layers',
    ])
    expect(selectCreatorResourceIds(available, { mode: 'none' })).toEqual([])
    expect(selectCreatorResourceIds(available, { mode: 'only', ids: [] })).toEqual([])
    expect(
      selectCreatorResourceIds(available, {
        mode: 'only',
        ids: ['layers', 'line', 'missing', 'line'],
      }),
    ).toEqual(['layers', 'line'])
    expect(available).toEqual(['brush', 'line', 'layers', 'brush'])
  })

  test('o schema não aceita um all com uma lista escondida nem uma seleção sem modo', () => {
    expect(CreatorResourceSelectionSchema.safeParse({ mode: 'all', ids: [] }).success).toBe(false)
    expect(CreatorResourceSelectionSchema.safeParse([]).success).toBe(false)
    expect(CreatorResourceSelectionSchema.safeParse({ mode: 'only', ids: [] }).success).toBe(true)
  })
})

describe('L0: camadas de autorização, oferta e apresentação', () => {
  test('uma entrada enxuta não apaga o recurso autorizado nem altera o conjunto da oferta', () => {
    const result = resolveCreatorPresentation(input())
    expect(result.authorizedIds).toEqual(['basic', 'advanced', 'legacy'])
    expect(result.offeredIds).toEqual(['basic', 'advanced'])
    expect(result.initialIds).toEqual(['basic'])
    expect(result.visibleIds).toEqual(['basic'])
    expect(result.moreIds).toEqual(['advanced'])
  })

  test('Mais recursos amplia a apresentação, mas não seleciona outro motor', () => {
    const result = resolveCreatorPresentation(
      input({ preference: preference(ENTRY.ref, 'expanded') }),
    )
    expect(result.initialIds).toEqual(['basic'])
    expect(result.visibleIds).toEqual(['basic', 'advanced'])
    expect(result.suppressedIds).toEqual([])
    expect(result.authorizedIds).toEqual(['basic', 'advanced', 'legacy'])
  })

  test('o preset aprofundado é uma escolha explícita e o simples permanece em Mais recursos', () => {
    const result = resolveCreatorPresentation(input({ preference: preference(ADVANCED.ref) }))
    expect(result.initialIds).toEqual(['advanced'])
    expect(result.offeredIds).toEqual(['basic', 'advanced'])
    expect(result.moreIds).toEqual(['basic'])
    expect(result.suppressedIds).toEqual(['basic'])
    const fallback = resolveCreatorPresentation(input({ fallbackPreset: ADVANCED }))
    expect(fallback.initialIds).toEqual(['basic'])
    expect(fallback.suppressedIds).toEqual([])
  })

  test('um avançado fora da oferta ou negado não substitui o simples', () => {
    for (const overrides of [
      { offer: { mode: 'only', ids: ['basic'] } as const },
      { authorizedIds: ['basic'] },
    ]) {
      const result = resolveCreatorPresentation(
        input({ ...overrides, preference: preference(ADVANCED.ref) }),
      )
      expect(result.initialIds).toEqual(['basic'])
      expect(result.suppressedIds).toEqual([])
      expect(result.visibleIds.includes('advanced')).toBe(false)
    }
  })

  test('a atividade seleciona recursos ofertáveis, sem conceder os que a autorização recusou', () => {
    const result = resolveCreatorPresentation(
      input({
        activity: { resources: { mode: 'only', ids: ['advanced', 'denied'] } },
        projectRequiredIds: ['denied'],
      }),
    )
    expect(result.offeredIds).toEqual(['advanced'])
    expect(result.visibleIds).toEqual(['advanced'])
    expect(result.requiredButDeniedIds).toEqual(['denied'])
  })

  test('uma substituição explicitamente definida na atividade não depende de Mais recursos', () => {
    const result = resolveCreatorPresentation(
      input({
        activity: {
          resources: { mode: 'all' },
          replacements: [{ from: 'basic', to: 'advanced' }],
        },
      }),
    )
    expect(result.initialIds).toEqual(['advanced'])
    expect(result.moreIds).toEqual(['basic'])
    expect(result.detail).toBe('initial')
  })

  test('o motor de um projeto antigo reaparece para continuidade sem voltar à oferta nova', () => {
    const result = resolveCreatorPresentation(
      input({
        preference: preference(ADVANCED.ref),
        projectRequiredIds: ['legacy', 'basic', 'revoked', 'legacy'],
      }),
    )
    expect(result.visibleIds).toEqual(['advanced', 'legacy', 'basic'])
    expect(result.offeredIds).toEqual(['basic', 'advanced'])
    expect(result.projectRequiredIds).toEqual(['legacy', 'basic', 'revoked'])
    expect(result.requiredButDeniedIds).toEqual(['revoked'])
    expect(result.authorizedIds.includes('revoked')).toBe(false)
  })

  test('preferência, atividade e conteúdo antigo juntos nunca restauram IA negada pela idade', () => {
    const tools = learnerToolsView({
      band: 'arquiteto',
      ageBand: 'faisca',
      policy: new Map(),
      retained: [],
      legacyJourney: ['ai', 'pensa'],
    })
    const result = resolveCreatorPresentation(
      input({
        authorizedIds: tools.capabilities,
        offer: { mode: 'all' },
        activity: { resources: { mode: 'all' } },
        projectRequiredIds: ['ai', 'pensa'],
        preference: preference(ADVANCED.ref, 'expanded'),
      }),
    )
    expect(result.requiredButDeniedIds).toEqual(['ai', 'pensa'])
    expect(result.visibleIds.includes('ai')).toBe(false)
    expect(result.visibleIds.includes('pensa')).toBe(false)
    expect(result.authorizedIds).toEqual(tools.capabilities)
  })

  test('licença/escola/contexto negados não são inferidos de um preset ou requisito do arquivo', () => {
    const result = resolveCreatorPresentation(
      input({
        authorizedIds: [],
        offer: { mode: 'all' },
        activity: { resources: { mode: 'all' }, replacements: [{ from: 'basic', to: 'advanced' }] },
        preference: preference(ADVANCED.ref, 'expanded'),
        projectRequiredIds: ['basic', 'advanced'],
      }),
    )
    expect(result.offeredIds).toEqual([])
    expect(result.visibleIds).toEqual([])
    expect(result.requiredButDeniedIds).toEqual(['basic', 'advanced'])
  })

  test('a resolução não modifica seus inputs, referências, preferências ou requisitos', () => {
    const source = input({
      preference: preference(ADVANCED.ref),
      projectRequiredIds: ['basic', 'legacy'],
    })
    const before = JSON.stringify(source)
    resolveCreatorPresentation(source)
    expect(JSON.stringify(source)).toBe(before)
  })
})

describe('L0: preferência versionada, independente por ferramenta', () => {
  test('schema de escrita não aceita idade, identidade ou direitos junto da preferência', () => {
    expect(
      CreatorToolPreferenceSchema.safeParse({ ...preference(), ageBand: 'realizador' }).success,
    ).toBe(false)
    expect(
      CreatorToolPreferenceSchema.safeParse({ ...preference(), capabilities: ['ai'] }).success,
    ).toBe(false)
    expect(
      CreatorToolPreferencePatchSchema.safeParse({
        tool: 'studio',
        preference: preference(),
        profileId: 'other',
      }).success,
    ).toBe(false)
    expect(
      CreatorToolPreferencePatchSchema.safeParse({ tool: 'studio', preference: null }).success,
    ).toBe(true)
  })

  test('alterar ou remover o Pinta conserva a preferência diferente do Molda', () => {
    const first = withCreatorToolPreference({ version: 1, tools: {} }, 'molda', {
      presetRef: { id: 'molda-faisca-entry', version: 1 },
      detail: 'initial',
      supports: { narration: true },
    })
    const both = withCreatorToolPreference(first, 'pinta', {
      presetRef: { id: 'pinta-construtor-entry', version: 1 },
      detail: 'expanded',
      supports: { words: true },
    })
    expect(both.tools.molda).toEqual(first.tools.molda)
    expect(first.tools.pinta).toBeUndefined()
    const removed = withCreatorToolPreference(both, 'pinta', null)
    expect(removed).toEqual(first)
    expect(both.tools.pinta?.detail).toBe('expanded')
  })

  test('campos futuros e item inválido não apagam irmãos válidos na leitura v1', () => {
    const stored = {
      version: 1,
      futureEnvelope: true,
      tools: {
        studio: {
          ...preference(),
          futureItem: true,
          presetRef: { ...ENTRY.ref, futureRef: true },
          supports: { words: false, futureSupport: true },
        },
        pinta: { presetRef: { id: 'broken', version: 0 }, detail: 'expanded' },
        futureTool: { unrecognized: true },
      },
    }
    const before = JSON.stringify(stored)
    expect(readCreatorToolPreferences(stored)).toEqual({
      version: 1,
      tools: { studio: { ...preference(), supports: { words: false } } },
    })
    expect(JSON.stringify(stored)).toBe(before)
    expect(CreatorToolPreferencesSchema.safeParse(stored).success).toBe(false)
  })

  test('envelope futuro não é reinterpretado como v1 e o writer não faz downgrade', () => {
    const future = { version: 2, tools: { studio: preference() } }
    expect(readCreatorToolPreferences(future)).toEqual({ version: 1, tools: {} })
    expect(CreatorToolPreferencesSchema.safeParse(future).success).toBe(false)
    expect(future.version).toBe(2)
  })

  test('referência futura pode ser guardada, mas resolve no fallback conhecido sem conceder recursos', () => {
    const future = { presetRef: { id: ENTRY.ref.id, version: 999 }, detail: 'initial' } as const
    expect(CreatorToolPreferenceSchema.safeParse(future).success).toBe(true)
    const result = resolveCreatorPresentation(input({ preference: future }))
    expect(result.usedFallback).toBe(true)
    expect(result.presetRef).toEqual(ENTRY.ref)
    expect(result.visibleIds).toEqual(['basic'])
    expect(result.authorizedIds).toEqual(['basic', 'advanced', 'legacy'])
  })

  test('referência de outra ferramenta cai no fallback; fallback de outra ferramenta cai no seguro', () => {
    const result = resolveCreatorPresentation(
      input({
        preference: { presetRef: { id: 'pinta-faisca-entry', version: 1 }, detail: 'initial' },
        fallbackPreset: safeCreatorPresentationPreset('pinta'),
      }),
    )
    expect(result.presetRef).toEqual({ id: 'studio-safe-entry', version: 1 })
    expect(result.visibleIds).toEqual([])
    expect(result.offeredIds).toEqual(['basic', 'advanced'])
  })

  test('apoios explicitamente desligados prevalecem, sem alterar oferta ou autorização', () => {
    const result = resolveCreatorPresentation(
      input({
        preference: { ...preference(), supports: { words: false, reducedMotion: true } },
      }),
    )
    expect(result.supports).toEqual({ words: false, narration: true, reducedMotion: true })
    expect(result.offeredIds).toEqual(['basic', 'advanced'])
  })
})

describe('L0: oferta do Estúdio cruza faixa, conquista e autorização', () => {
  const all = [...STUDIO_PRESENTATION_EXTENSION_IDS]
  const studio = (
    overrides: Partial<Parameters<typeof resolveStudioExtensionPresentation>[0]> = {},
  ) =>
    resolveStudioExtensionPresentation({
      band: 'inventor',
      authorizedExtensionIds: all,
      earnedExtensionIds: all,
      ...overrides,
    })

  test('Faísca só recebe Cena Viva/Treino e nenhum bloco ou extensão nasce da faixa sozinha', () => {
    const result = studio({ band: 'faisca' })
    expect(result.initialIds).toEqual(['cena-viva'])
    expect(result.offeredIds).toEqual(['cena-viva', 'jogo-de-treino'])
    expect(studio({ band: 'faisca', earnedExtensionIds: [] }).offeredIds).toEqual([])
    expect(studio({ authorizedExtensionIds: [] }).offeredIds).toEqual([])
  })

  test('a oferta da faixa não é substituída por preferência adulta ou extensão futura', () => {
    const result = studio({
      band: 'faisca',
      authorizedExtensionIds: [...all, 'multiplayer', 'python-turtle'],
      earnedExtensionIds: [...all, 'multiplayer', 'python-turtle'],
      preference: {
        presetRef: { id: 'studio-realizador-advanced', version: 1 },
        detail: 'expanded',
      },
    })
    expect(result.offeredIds).toEqual(['cena-viva', 'jogo-de-treino'])
    expect(result.visibleIds).toEqual(['cena-viva', 'jogo-de-treino'])
    expect(result.suppressedIds).toEqual([])
  })

  test('aniversário/conquista/expanded não trocam motores no preset padrão', () => {
    const initial = studio()
    const expanded = studio({
      preference: {
        presetRef: creatorPresentationPresetForBand('studio', 'inventor').ref,
        detail: 'expanded',
      },
    })
    expect(initial.initialIds).toEqual(['game-2d', 'game-3d'])
    expect(expanded.initialIds).toEqual(initial.initialIds)
    expect(expanded.suppressedIds).toEqual([])
    expect(expanded.visibleIds).toContain('game-2d-advanced')
    expect(expanded.visibleIds).toContain('game-3d-advanced')
  })

  test('aprofundamento escolhido promove só os avançados elegíveis e conserva os simples', () => {
    const result = studio({
      preference: {
        presetRef: { id: 'studio-inventor-advanced', version: 1 },
        detail: 'initial',
      },
      projectRequiredExtensionIds: ['game-2d'],
    })
    expect(result.initialIds).toEqual(['game-2d-advanced', 'game-3d-advanced'])
    expect(result.moreIds).toContain('game-2d')
    expect(result.moreIds).toContain('game-3d')
    expect(result.visibleIds).toEqual(['game-2d-advanced', 'game-3d-advanced', 'game-2d'])
    const withoutGrant = studio({
      earnedExtensionIds: all.filter((id) => id !== 'game-3d-advanced'),
      preference: { presetRef: { id: 'studio-inventor-advanced', version: 1 }, detail: 'initial' },
    })
    expect(withoutGrant.initialIds).toEqual(['game-2d-advanced', 'game-3d'])
  })

  test('um avançado conquistado sem o simples ainda pode ter destaque por escolha explícita', () => {
    const result = studio({
      earnedExtensionIds: ['game-2d-advanced'],
      preference: {
        presetRef: { id: 'studio-construtor-advanced', version: 1 },
        detail: 'initial',
      },
    })
    expect(result.initialIds).toEqual(['game-2d-advanced'])
    expect(result.offeredIds).toEqual(['game-2d-advanced'])
  })

  test('motor autorizado de projeto antigo continua editável fora da oferta, sem grant novo', () => {
    const result = studio({
      band: 'faisca',
      earnedExtensionIds: [],
      projectRequiredExtensionIds: ['game-3d'],
    })
    expect(result.offeredIds).toEqual([])
    expect(result.visibleIds).toEqual(['game-3d'])
    expect(result.requiredButDeniedIds).toEqual([])
    const denied = studio({
      band: 'faisca',
      authorizedExtensionIds: ['cena-viva'],
      projectRequiredExtensionIds: ['game-3d'],
    })
    expect(denied.visibleIds).toEqual(['cena-viva'])
    expect(denied.requiredButDeniedIds).toEqual(['game-3d'])
  })

  test('sem faixa conhecida a entrada é conservadora e presets são imutáveis/versionados', () => {
    const preset = creatorPresentationPresetForBand('studio', null)
    expect(preset.ref).toEqual({ id: 'studio-faisca-entry', version: 1 })
    expect(Object.isFrozen(preset)).toBe(true)
    expect(Object.isFrozen(preset.ref)).toBe(true)
    expect(creatorPresentationPresetsForBand('studio', 'explorador').length).toBe(1)
    expect(creatorPresentationPresetsForBand('studio', 'construtor').length).toBe(2)
    expect(creatorPresentationPresetsForBand('molda', 'realizador').length).toBe(1)
    expect(studio({ band: null }).offeredIds).toEqual(['cena-viva', 'jogo-de-treino'])
  })
})
