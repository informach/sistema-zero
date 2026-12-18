import type { BlockDefinition } from '../../blockly/blocks/types'
import { extensionWorkspaceData } from '../../blockly/extensionWorkspaceStore'
import {
  type ActorPickerOption,
  registerActorPickerSource,
} from '../../blockly/fields/actorPickerSources'
import type { ProjectAsset } from '../../core/projectAssets'
import { buildExtensionPalette, flatFamily } from '../extensionPalette'
import { CENA_STAGE_DATA_KEY } from './areas'
import { CENA_READY_ART, cenaReadyArtOfKind, svgDataUrl } from './art'
import { cenaAssetPicture, isCenaSceneAsset } from './assetPicture'
import {
  CENA_BLOCKS,
  CENA_COMMAND_CHECK,
  CENA_DRAWERS,
  CENA_RECORDING_NAME,
  CENA_WORDS_EXTENSION,
  type CenaBlockEntry,
  type CenaPart,
  cenaBlockType,
  isCenaName,
} from './catalog'
import { CENA_ICONS, RECORD_NEW_ICON, recordingIcon } from './icons'

/** As fontes do campo de ator (`field_actor_picker`) da Cena Viva. */
export const CENA_ACTOR_SOURCE = 'cv-elenco'
export const CENA_SCENE_SOURCE = 'cv-cenas'
export const CENA_RECORDING_SOURCE = 'cv-falas'

const readyOptions = (kind: 'character' | 'scene'): ActorPickerOption[] =>
  cenaReadyArtOfKind(kind).map((art) => ({
    value: art.value,
    label: art.label,
    src: svgDataUrl(art.svg),
  }))

const assetOption = (asset: ProjectAsset): ActorPickerOption => ({
  value: asset.name,
  label: asset.name,
  src: cenaAssetPicture(asset),
})

/**
 * Quem pode fazer: as artes prontas e os desenhos do projeto (vindos do Pinta). Um cenário (o do
 * Pinta Cenários ou um fundo, `isCenaSceneAsset`) não é personagem. Na mesa 3D, também as peças do Molda.
 */
registerActorPickerSource(CENA_ACTOR_SOURCE, ({ assets, workspace }) => [
  ...readyOptions('character'),
  ...assets.filter((asset) => asset.kind === 'image' && !isCenaSceneAsset(asset)).map(assetOption),
  ...(usesTableStage(workspace)
    ? assets.filter((asset) => asset.kind === 'model3d' && isCenaName(asset.name)).map(assetOption)
    : []),
])

/** O projeto usa o palco 3D (a mesa)? Lido dos dados do palco no workspace. */
export function usesTableStage(workspace: unknown): boolean {
  if (typeof workspace !== 'object' || workspace === null) return false
  const data = extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)
  return Boolean(data && typeof data === 'object' && (data as { palco?: unknown }).palco === '3d')
}
/** Os cenários tirados da fileira do palco (17/12/2026), lidos dos dados do palco no workspace. */
function hiddenScenes(workspace: unknown): readonly string[] {
  if (typeof workspace !== 'object' || workspace === null) return []
  const data = extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)
  const fora = data && typeof data === 'object' ? (data as { fora?: unknown }).fora : undefined
  return Array.isArray(fora) ? fora.filter((item): item is string => typeof item === 'string') : []
}
/** Os cenários: os prontos e os do projeto, menos os tirados da fileira (o do bloco fica). */
registerActorPickerSource(CENA_SCENE_SOURCE, ({ assets, workspace, current }) => {
  const fora = hiddenScenes(workspace)
  return [...readyOptions('scene'), ...assets.filter(isCenaSceneAsset).map(assetOption)].filter(
    (option) => option.value === current || !fora.includes(option.value),
  )
})
/** O valor da opção "gravar uma fala" (uma ação: nunca fica gravado no bloco). */
export const CENA_RECORD_NEW_VALUE = 'fala-nova'

interface RecordingWorkspace {
  /** O editor abre o gravador e devolve o nome do som guardado (só com a autorização). */
  __szRecordSpeech?: (onSaved: (name: string) => void) => void
}

registerActorPickerSource(CENA_RECORDING_SOURCE, ({ assets, workspace }) => {
  const recordings: ActorPickerOption[] = assets.flatMap((asset) => {
    const match = asset.kind === 'audio' ? CENA_RECORDING_NAME.exec(asset.name) : null
    if (!match) return []
    const number = Number(match[1])
    return [{ value: asset.name, label: `gravação ${number}`, src: recordingIcon(number) }]
  })
  const record = (workspace as RecordingWorkspace | undefined)?.__szRecordSpeech
  return record
    ? [
        ...recordings,
        {
          value: CENA_RECORD_NEW_VALUE,
          label: 'gravar uma fala',
          src: RECORD_NEW_ICON,
          action: (choose) => record(choose),
        },
      ]
    : recordings
})

/** O valor com que cada tipo de campo nasce na paleta. */
const DEFAULT_VALUE: Readonly<Record<string, string>> = {
  QUEM: 'pronta:gato',
  EM: 'pronta:estrela',
  ATE: 'pronta:estrela',
  CENA: 'pronta:praia',
  GRAV: 'fala-1',
}

function field(part: CenaPart, entry: CenaBlockEntry): Record<string, unknown> {
  const size = part.size ?? 48
  switch (part.kind) {
    case 'icon':
      return {
        type: 'field_image',
        src: CENA_ICONS[part.icon ?? 'estrela'],
        width: size,
        height: size,
        alt: entry.word,
      }
    case 'select':
      return {
        type: 'field_dropdown',
        name: part.name,
        options: (part.options ?? []).map((o) => [
          { src: o.src, width: size, height: size, alt: o.label },
          o.value,
        ]),
      }
    default:
      return {
        type: 'field_actor_picker',
        name: part.name,
        value: DEFAULT_VALUE[part.name ?? ''] ?? '',
        source:
          part.kind === 'scene'
            ? CENA_SCENE_SOURCE
            : part.kind === 'recording'
              ? CENA_RECORDING_SOURCE
              : CENA_ACTOR_SOURCE,
        size,
      }
  }
}

/**
 * A ordem À VISTA das partes: a figura do bloco primeiro, depois as escolhas (canvas "Cena Viva:
 * blocos e palco redesenhados", 15/12/2026: no chapéu, a bandeira vem antes de quem faz). Só a
 * vista muda: os campos, os argumentos e o que é salvo continuam na ordem do catálogo.
 */
export function cenaMessageOrder(parts: readonly CenaPart[]): number[] {
  const indexes = parts.map((_, index) => index)
  return [
    ...indexes.filter((index) => parts[index]?.kind === 'icon'),
    ...indexes.filter((index) => parts[index]?.kind !== 'icon'),
  ]
}

function blockOf(entry: CenaBlockEntry): BlockDefinition {
  const base = {
    message0: cenaMessageOrder(entry.parts)
      .map((index) => `%${index + 1}`)
      .join(' '),
    args0: entry.parts.map((part) => field(part, entry)),
    inputsInline: true,
    tooltip: entry.tooltip,
    // A palavra ao lado da figura, quando o editor pede (faixa Explorador).
    extensions: [CENA_WORDS_EXTENSION],
  }
  if (entry.hat)
    return {
      ...base,
      type: cenaBlockType(entry) as `sz_frame_${string}_${string}`,
      nextStatement: CENA_COMMAND_CHECK,
    }
  return {
    ...base,
    type: cenaBlockType(entry),
    // O corpo fica numa linha própria (`message1`): ao lado da figura, o Blockly
    // desenha um C enorme (achado do protótipo).
    ...(entry.body
      ? {
          message1: '%1',
          args1: [{ type: 'input_statement', name: 'FAZER', check: CENA_COMMAND_CHECK }],
          // O motor grava o corpo na hora; a condição é consultada depois, ao executar.
          bodyExecution: 'sync-callback' as const,
        }
      : {}),
    // Os comandos só encaixam embaixo de um "Quando" ou num corpo da Cena Viva (`CVCommand`); fora
    // disso a checagem de posição (`placement` sem raiz) os recusa, e soltos são rascunho.
    placement: { root: [], nested: [], role: 'command' },
    previousStatement: CENA_COMMAND_CHECK,
    // ⚠️ O Fim fica SEM a chave: no JSON do Blockly, `nextStatement: null` é um encaixe que aceita
    // qualquer bloco, não a falta dele.
    ...(entry.end ? {} : { nextStatement: CENA_COMMAND_CHECK }),
  }
}

const CENA_BLOCK_DEFINITIONS: BlockDefinition[] = CENA_BLOCKS.map(blockOf)

/** As 6 gavetas, cada uma com os blocos dela, na ordem do catálogo. */
export const CENA_PALETTE = CENA_DRAWERS.map((drawer) =>
  flatFamily(
    drawer.name,
    CENA_BLOCKS.filter((entry) => entry.drawer === drawer.id).map(cenaBlockType),
  ),
)

const CENA_PALETTE_VIEW = buildExtensionPalette({
  name: 'Cena Viva',
  colour: CENA_DRAWERS[0]?.colour ?? '#e0960a',
  tree: CENA_PALETTE,
  familyColours: CENA_DRAWERS.map((drawer) => drawer.colour),
  blocks: CENA_BLOCK_DEFINITIONS,
  order: 'source',
})

export const cenaVivaBlocks: BlockDefinition[] = CENA_PALETTE_VIEW.blocks
export const cenaVivaToolboxCategory = CENA_PALETTE_VIEW.toolbox

/** Todas as artes prontas (para o motor do palco e para "mudar no Pinta"). */
export { CENA_READY_ART }
