/**
 * Presets L0 v1 (08/12/2026). São oferta/apresentação, não política de direitos.
 * Uma mudança de sentido cria versão nova; nenhuma preferência modifica o conteúdo do projeto.
 */
import { AGE_BANDS, type AgeBand } from '../age-bands'
import {
  CREATOR_PRESENTATION_TOOLS,
  type CreatorPresentationInput,
  type CreatorPresentationPreset,
  type CreatorPresentationResolution,
  type CreatorPresentationTool,
  type CreatorResourceSelection,
  type CreatorToolPreference,
  resolveCreatorPresentation,
  selectCreatorResourceIds,
} from './presentation'

export const CREATOR_PRESENTATION_PRESET_VERSION = 2

/** Identidades JavaScript. O contrato Python e seus grants continuam em seu resolvedor próprio. */
export const STUDIO_PRESENTATION_EXTENSION_IDS = [
  'cena-viva',
  'jogo-de-treino',
  'game-2d',
  'game-3d',
  'world-3d',
  'game-2d-advanced',
  'game-3d-advanced',
] as const

type StudioExtension = (typeof STUDIO_PRESENTATION_EXTENSION_IDS)[number]
interface StudioBandPresentation {
  readonly initial: readonly StudioExtension[]
  readonly additional: readonly StudioExtension[]
}
const LATER_STUDIO: StudioBandPresentation = {
  initial: ['game-2d', 'game-3d'],
  additional: ['cena-viva', 'jogo-de-treino', 'world-3d', 'game-2d-advanced', 'game-3d-advanced'],
}
const STUDIO_BAND_PRESENTATION: Readonly<Record<AgeBand, StudioBandPresentation>> = {
  faisca: { initial: ['cena-viva'], additional: ['jogo-de-treino'] },
  explorador: {
    initial: ['cena-viva', 'jogo-de-treino'],
    additional: ['game-2d', 'game-3d', 'world-3d'],
  },
  construtor: {
    initial: ['game-2d'],
    additional: ['cena-viva', 'jogo-de-treino', 'game-3d', 'world-3d', 'game-2d-advanced'],
  },
  inventor: LATER_STUDIO,
  arquiteto: LATER_STUDIO,
  visionario: LATER_STUDIO,
  realizador: LATER_STUDIO,
}

function freezePreset(preset: CreatorPresentationPreset): CreatorPresentationPreset {
  Object.freeze(preset.ref)
  if (preset.initialResources.mode === 'only') Object.freeze(preset.initialResources.ids)
  Object.freeze(preset.initialResources)
  Object.freeze(preset.defaultSupports)
  if (preset.replacements) {
    for (const replacement of preset.replacements) Object.freeze(replacement)
    Object.freeze(preset.replacements)
  }
  return Object.freeze(preset)
}

function entryPreset(
  tool: CreatorPresentationTool,
  band: AgeBand,
  version = CREATOR_PRESENTATION_PRESET_VERSION,
): CreatorPresentationPreset {
  return freezePreset({
    schemaVersion: 1,
    ref: { id: `${tool}-${band}-entry`, version },
    tool,
    // L0 não inventa famílias do Pinta/Molda/Pensa: seus adaptadores mantêm a oferta existente.
    // O all é explícito e limitado por authorizedIds + offer, até os presets finos de L1/L2.
    initialResources:
      tool === 'studio'
        ? {
            mode: 'only',
            ids:
              version === 1
                ? [...STUDIO_BAND_PRESENTATION[band].initial]
                : [band === 'faisca' || band === 'explorador' ? 'cena-viva' : 'game-2d'],
          }
        : { mode: 'all' },
    defaultSupports: {
      words: version === 1 ? band !== 'faisca' : true,
      narration: version === 1,
      largeControls: band === 'faisca' || band === 'explorador',
      reducedMotion: false,
    },
  })
}

function advancedStudioPreset(band: AgeBand): CreatorPresentationPreset | null {
  if (band === 'faisca' || band === 'explorador') return null
  const replacements = [
    { from: 'game-2d', to: 'game-2d-advanced' },
    ...(band === 'construtor' ? [] : [{ from: 'game-3d', to: 'game-3d-advanced' }]),
  ]
  const initial = STUDIO_BAND_PRESENTATION[band].initial.flatMap((id) => {
    const replacement = replacements.find((entry) => entry.from === id)
    return replacement ? [id, replacement.to] : [id]
  })
  return freezePreset({
    ...entryPreset('studio', band, 1),
    ref: { id: `studio-${band}-advanced`, version: 1 },
    initialResources: { mode: 'only', ids: initial },
    replacements,
  })
}

const PRESETS: readonly CreatorPresentationPreset[] = Object.freeze([
  ...CREATOR_PRESENTATION_TOOLS.flatMap((tool) =>
    AGE_BANDS.map((band) => entryPreset(tool, band, 1)),
  ),
  ...CREATOR_PRESENTATION_TOOLS.flatMap((tool) => AGE_BANDS.map((band) => entryPreset(tool, band))),
  ...AGE_BANDS.flatMap((band) => {
    const preset = advancedStudioPreset(band)
    return preset ? [preset] : []
  }),
])

export function creatorPresentationPresets(
  tool: CreatorPresentationTool,
): readonly CreatorPresentationPreset[] {
  return PRESETS.filter((preset) => preset.tool === tool)
}

/** As escolhas atuais do seletor, sem atribuir outra faixa à pessoa nem apagar referências antigas. */
export function creatorPresentationPresetsForBand(
  tool: CreatorPresentationTool,
  band: AgeBand | null,
): readonly CreatorPresentationPreset[] {
  const prefix = `${tool}-${band ?? 'faisca'}-`
  return PRESETS.filter(
    (preset) =>
      preset.tool === tool &&
      preset.ref.version === CREATOR_PRESENTATION_PRESET_VERSION &&
      preset.ref.id.startsWith(prefix),
  )
}

/** Sem faixa conhecida, só a referência de entrada Faísca; isso não concede seus recursos. */
export function creatorPresentationPresetForBand(
  tool: CreatorPresentationTool,
  band: AgeBand | null,
): CreatorPresentationPreset {
  const id = `${tool}-${band ?? 'faisca'}-entry`
  const preset = PRESETS.find(
    (entry) =>
      entry.tool === tool &&
      entry.ref.id === id &&
      entry.ref.version === CREATOR_PRESENTATION_PRESET_VERSION,
  )
  if (!preset) throw new Error('Preset de apresentação desconhecido.')
  return preset
}

/** P e O são ofertáveis; H permanece fora. A preferência não muda esta seleção. */
export function studioExtensionOfferForBand(band: AgeBand | null): CreatorResourceSelection {
  const entry = STUDIO_BAND_PRESENTATION[band ?? 'faisca']
  return { mode: 'only', ids: [...entry.initial, ...entry.additional] }
}

/**
 * JavaScript: a oferta precisa da faixa E do repertório conferido, além da autorização atual.
 * Ter um bloco reconhecido identifica a extensão; não prova que um starter completo já é utilizável.
 * O host ainda confere cada bloco do modelo antes de criar um projeto.
 */
export function resolveStudioExtensionPresentation(input: {
  readonly band: AgeBand | null
  readonly authorizedExtensionIds: readonly string[]
  readonly earnedExtensionIds: readonly string[]
  readonly preference?: CreatorToolPreference
  readonly activity?: CreatorPresentationInput['activity']
  readonly projectRequiredExtensionIds?: readonly string[]
}): CreatorPresentationResolution {
  const earnedOffer = selectCreatorResourceIds(
    input.earnedExtensionIds,
    studioExtensionOfferForBand(input.band),
  )
  return resolveCreatorPresentation({
    tool: 'studio',
    authorizedIds: input.authorizedExtensionIds,
    offer: { mode: 'only', ids: earnedOffer },
    presets: creatorPresentationPresets('studio'),
    fallbackPreset: creatorPresentationPresetForBand('studio', input.band),
    ...(input.preference ? { preference: input.preference } : {}),
    ...(input.activity ? { activity: input.activity } : {}),
    ...(input.projectRequiredExtensionIds
      ? { projectRequiredIds: input.projectRequiredExtensionIds }
      : {}),
  })
}
