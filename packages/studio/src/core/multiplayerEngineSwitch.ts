import {
  type EngineId,
  type EngineSelection,
  MULTIPLAYER_AUTHORING_VERSION,
  MULTIPLAYER_ENGINE_LANGUAGES,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import {
  type StudioProjectMultiplayer,
  type StudioProjectMultiplayerEngineSwitch,
  StudioProjectMultiplayerSchema,
} from '@sistemazero/core/studio/project-multiplayer'
import {
  STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_MAP_VERSION,
  STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION,
} from '@sistemazero/core/studio/project-multiplayer-format'
import { CAMPAIGN_RULE_PREFIX } from '../official-extensions/multiplayer/adapters/game2dAdvancedCampaignIds'
import { MULTIPLAYER_ENGINE_NAMES } from '../official-extensions/multiplayer/ai'
import { multiplayerEngineDimension } from '../official-extensions/multiplayer/engineDimension'
import { WORLD_3D_TERRAIN_PREFIX } from '../official-extensions/world-3d/multiplayerMapIds'
import { WORLD_3D_WATER_PREFIX } from '../official-extensions/world-3d/multiplayerWater'
import { BEHAVIOR_AREA_LABELS } from './behaviorAreas'
import { type EditableStudioProject, isPythonProject } from './editableProject'
import {
  assertMultiplayerRecord,
  type MultiplayerRuleIdCategory,
  multiplayerRuleIds,
} from './multiplayerProject'
import { copyProjectJson, ProjectDocumentError } from './projectDocumentGuards'

/**
 * A troca de motor do Multiplayer (MP-31): o registro guardado acompanha o motor que o projeto tem
 * AGORA, com um mapa explícito dos ids. Carregado sob demanda, só para projeto que tem o registro.
 *
 * Quem troca o motor é a loja de extensões (tirar um motor e pôr outro). O código e os blocos da
 * criança nunca são tocados aqui: as regras da partida vêm do código, e o registro é a cópia da
 * última compilação. Sem esta troca, o registro ficaria com o motor antigo ("engine-changed") e com
 * partes que só existem nele.
 *
 * - **Pares:** só entre motores da mesma linguagem e da mesma dimensão (as regras 2D ou 3D são as
 *   mesmas nos dois). O resto é recusado com o lugar e o que trocar, e nada muda.
 * - **Ids estáveis:** cada id da cópia anterior (peças, objetos, ações, valores, objetivos, fases,
 *   equipes, formas e vagas) vai para o MESMO id no motor novo. O que era do motor antigo (a
 *   aventura do Jogo 2D Avançado, o mapa e a água do Mundo 3D) sai, listado em `removed`, e a cópia
 *   das regras sai junto: ela era daquele motor, e a próxima conferência faz a do motor novo.
 * - **Um nome que o motor novo guarda para si** (`aventura-`, `terreno-`, `map-`, `agua-`) é
 *   recusado com o lugar e o que trocar: o motor novo leria a peça da criança como dele.
 * - **Desfazer:** o registro novo (versão 2) leva a cópia EXATA do anterior. Pôr o motor anterior
 *   de volta devolve essa cópia como estava, com as partes do motor e o manifesto.
 * - **Versões:** um registro da versão 1 vira versão 2 só na troca, e a cópia dele vai junto
 *   (o backup antes de migrar). Um registro sem troca continua byte a byte igual.
 */

export interface MultiplayerEngineSwitchProblem {
  /** O lugar no registro (`$.multiplayer…`). */
  readonly path: string
  /** Uma frase para a criança: o lugar e o que trocar. */
  readonly message: string
}

export type MultiplayerEngineSwitchResult =
  | {
      readonly ok: true
      /** `unchanged`: o registro já é do motor do projeto; `undone`: voltou ao anterior. */
      readonly outcome: 'unchanged' | 'switched' | 'undone'
      readonly record: StudioProjectMultiplayer
    }
  | { readonly ok: false; readonly problems: readonly MultiplayerEngineSwitchProblem[] }

type Category = MultiplayerRuleIdCategory
type Ids = StudioProjectMultiplayerEngineSwitch['ids']
type Removed = StudioProjectMultiplayerEngineSwitch['removed']

/** Os nomes que cada motor cria nas regras e guarda para si. */
const ENGINE_OWNED_PREFIXES: Readonly<Partial<Record<EngineId, readonly string[]>>> = Object.freeze(
  {
    'game-2d-advanced': [CAMPAIGN_RULE_PREFIX, 'map-'],
    'world-3d': [WORLD_3D_TERRAIN_PREFIX, 'map-', WORLD_3D_WATER_PREFIX],
  },
)

/** Para quê o motor guarda esses nomes (a frase da recusa). */
const ENGINE_OWNED_PURPOSE: Readonly<Partial<Record<EngineId, string>>> = Object.freeze({
  'game-2d-advanced': 'a aventura',
  'world-3d': 'o terreno, o mapa e a água do mundo',
})

const PART_NAMES: Readonly<Record<Exclude<Category, 'instances'>, string>> = Object.freeze({
  entities: 'A peça',
  actions: 'A ação',
  globals: 'O valor compartilhado',
  objectives: 'O objetivo',
  phases: 'A fase',
  teams: 'A equipe',
  assets: 'A forma de colisão',
})

const DIMENSION_NAMES = Object.freeze({ '2d': '2D', '3d': '3D' })
const SLOTS = [1, 2, 3, 4] as const
const NOTHING_CHANGED = 'Nada mudou.'

const owned = (engineId: EngineId, id: string) =>
  (ENGINE_OWNED_PREFIXES[engineId] ?? []).some((prefix) => id.startsWith(prefix))

const sameEngine = (a: EngineSelection, b: EngineSelection) =>
  a.engineId === b.engineId && a.language === b.language && a.engineVersion === b.engineVersion

function refuse(...problems: MultiplayerEngineSwitchProblem[]): MultiplayerEngineSwitchResult {
  return { ok: false, problems }
}

/** O motor declarado no projeto, ou o motivo de não haver um só. */
function installedEngine(
  project: EditableStudioProject,
): EngineSelection | 'none' | 'many' | 'no-multiplayer' {
  const extensions = project.installedExtensions
  if (
    !extensions.some(
      (item) => item.id === 'multiplayer' && item.version === MULTIPLAYER_AUTHORING_VERSION,
    )
  )
    return 'no-multiplayer'
  const engines = extensions.filter((item) => Object.hasOwn(MULTIPLAYER_ENGINE_LANGUAGES, item.id))
  if (engines.length === 0) return 'none'
  if (engines.length > 1) return 'many'
  const engineId = engines[0]!.id as EngineId
  return {
    engineId,
    language: MULTIPLAYER_ENGINE_LANGUAGES[engineId],
    engineVersion: engines[0]!.version,
  }
}

/** Os motores da mesma linguagem e dimensão, pelo nome que a loja mostra. */
function pairsOf(engine: EngineSelection, dimension: RulesArtifact['dimension']): string {
  const names = (Object.keys(MULTIPLAYER_ENGINE_LANGUAGES) as EngineId[])
    .filter(
      (id) =>
        MULTIPLAYER_ENGINE_LANGUAGES[id] === engine.language &&
        multiplayerEngineDimension(id) === dimension,
    )
    .map((id) => MULTIPLAYER_ENGINE_NAMES[id])
  return names.length > 1
    ? `${names.slice(0, -1).join(', ')} ou ${names[names.length - 1]}`
    : (names[0] ?? '')
}

/** A cópia do registro para o desfazer: sem o anterior dele (um passo só). */
function undoCopy(record: StudioProjectMultiplayer): StudioProjectMultiplayer {
  const copy = copyProjectJson(record) as StudioProjectMultiplayer
  if (copy.version !== STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION) return copy
  const { previous: _previous, ...engineSwitch } = copy.engineSwitch
  return { ...copy, engineSwitch }
}

/**
 * Leva o registro Multiplayer do projeto ao motor instalado. Função pura: não grava e não altera o
 * projeto recebido. O resultado passa pela mesma conferência de um arquivo importado.
 */
export async function planMultiplayerEngineSwitch(
  project: EditableStudioProject,
): Promise<MultiplayerEngineSwitchResult> {
  if (!project.multiplayer)
    return refuse({
      path: '$.multiplayer',
      message: `Este jogo ainda não guardou as regras do Multiplayer. ${NOTHING_CHANGED}`,
    })
  let record: StudioProjectMultiplayer
  try {
    record = await assertMultiplayerRecord(project.multiplayer)
  } catch (error) {
    if (error instanceof ProjectDocumentError)
      return refuse({ path: error.path, message: `${error.message} ${NOTHING_CHANGED}` })
    throw error
  }
  const target = installedEngine(project)
  if (target === 'no-multiplayer')
    return refuse({
      path: '$.installedExtensions',
      message: `Ponha o Multiplayer de volta em Extensões antes de trocar o motor. ${NOTHING_CHANGED}`,
    })
  if (target === 'many')
    return refuse({
      path: '$.installedExtensions',
      message: `O jogo está com dois motores. Deixe um só em Extensões e tente de novo. ${NOTHING_CHANGED}`,
    })
  if (target === 'none') {
    // O Pro usa o motor da cópia na pasta, sem declará-lo; quem confere é o servidor.
    if (project.kind === 'pro') return { ok: true, outcome: 'unchanged', record }
    return refuse({
      path: '$.installedExtensions',
      message: `Escolha o motor do jogo em Extensões. As regras do Multiplayer esperam por ele. ${NOTHING_CHANGED}`,
    })
  }
  const from = record.engine
  if (sameEngine(from, target)) return { ok: true, outcome: 'unchanged', record }

  // Voltar ao motor anterior devolve a cópia exata de antes da troca.
  if (
    record.version === STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION &&
    record.engineSwitch.previous &&
    sameEngine(record.engineSwitch.from, target)
  )
    return {
      ok: true,
      outcome: 'undone',
      record: await assertMultiplayerRecord(copyProjectJson(record.engineSwitch.previous)),
    }

  const language = isPythonProject(project) ? 'python' : 'javascript'
  const targetName = MULTIPLAYER_ENGINE_NAMES[target.engineId]
  if (target.language !== language || from.language !== target.language)
    return refuse({
      path: '$.multiplayer.engine.language',
      message: `As regras do Multiplayer deste jogo são em ${from.language === 'python' ? 'Python' : 'JavaScript'}, e o ${targetName} é de outra linguagem. Escolha um motor de ${from.language === 'python' ? 'Python' : 'JavaScript'}. ${NOTHING_CHANGED}`,
    })

  const checked = record.rules === undefined ? null : validateRules(record.rules)
  if (checked && !checked.ok)
    return refuse({
      path: '$.multiplayer.rules',
      message: `As regras guardadas do Multiplayer não conferem. O original foi preservado. ${NOTHING_CHANGED}`,
    })
  const rules = checked?.ok ? checked.value : null
  const dimension = rules?.dimension ?? multiplayerEngineDimension(from.engineId)
  const targetDimension = multiplayerEngineDimension(target.engineId)
  if (dimension !== targetDimension)
    return refuse({
      path: '$.multiplayer.rules.dimension',
      message: `As regras da partida deste jogo são ${DIMENSION_NAMES[dimension]}, na configuração da partida em ${BEHAVIOR_AREA_LABELS.molds}, e o ${targetName} é ${DIMENSION_NAMES[targetDimension]}. Escolha o ${pairsOf(from, dimension)}, ou mude a configuração da partida para ${DIMENSION_NAMES[targetDimension]} e confira as regras de novo. ${NOTHING_CHANGED}`,
    })

  const ids: Ids = {
    entities: [],
    instances: [],
    actions: [],
    globals: [],
    objectives: [],
    phases: [],
    teams: [],
    assets: [],
    slots: SLOTS.map((slot) => [slot, slot] as [1 | 2 | 3 | 4, 1 | 2 | 3 | 4]),
  }
  const removed: Removed = {
    entities: [],
    instances: [],
    actions: [],
    globals: [],
    objectives: [],
    phases: [],
    teams: [],
    assets: [],
  }
  // Um motor novo da mesma família de nomes (só a versão mudou) não tira nada.
  const leaving = from.engineId === target.engineId ? null : from.engineId
  let engineCopy = false
  if (rules) {
    const engineDefinitions = new Set(
      rules.entities.filter((item) => leaving && owned(leaving, item.id)).map((item) => item.id),
    )
    const problems: MultiplayerEngineSwitchProblem[] = []
    for (const [category, list] of Object.entries(multiplayerRuleIds(rules)) as [
      Category,
      (string | number)[],
    ][]) {
      for (const id of list) {
        const fromEngine =
          category === 'instances'
            ? engineDefinitions.has(
                rules.initialState.entities.find((item) => item.entityId === id)!.definitionId,
              )
            : leaving !== null && owned(leaving, id as string)
        if (fromEngine) {
          ;(removed[category] as (string | number)[]).push(id)
          continue
        }
        // Só a versão mudou: os nomes reservados são do próprio motor e ficam.
        if (leaving !== null && category !== 'instances' && owned(target.engineId, id as string))
          problems.push({
            path: `$.multiplayer.rules.${category}.${id}`,
            message: `${PART_NAMES[category]} "${id}", nas regras da partida em ${BEHAVIOR_AREA_LABELS.molds}, usa um nome que o ${targetName} guarda para ${ENGINE_OWNED_PURPOSE[target.engineId]}. Troque esse nome nas regras e confira as regras de novo. ${NOTHING_CHANGED}`,
          })
        ;(ids[category] as [string | number, string | number][]).push([id, id])
      }
    }
    if (problems.length) return refuse(...problems)
    // A água do Mundo 3D também põe campos nas peças da criança: a cópia é daquele motor.
    engineCopy =
      Object.values(removed).some((list) => list.length > 0) ||
      (leaving !== null &&
        rules.entities.some((item) => item.fields.some((field) => owned(leaving, field.id))))
  }

  const { manifest: _manifest, rules: _rules, rulesHash: _rulesHash, ...configuration } = record
  const keepRules = rules !== null && !engineCopy
  const next = StudioProjectMultiplayerSchema.parse({
    version: STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION,
    minimumPlayers: configuration.minimumPlayers,
    engine: target,
    ...(keepRules ? { rules: record.rules, rulesHash: record.rulesHash } : {}),
    engineSwitch: {
      version: STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_MAP_VERSION,
      from,
      to: target,
      ids,
      removed,
      previous: undoCopy(record),
    },
  })
  return { ok: true, outcome: 'switched', record: await assertMultiplayerRecord(next) }
}
