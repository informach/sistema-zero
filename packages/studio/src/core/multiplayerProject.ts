import {
  canonicalRulesBytes,
  type EngineSelection,
  MULTIPLAYER_AUTHORING_VERSION,
  MULTIPLAYER_ENGINE_LANGUAGES,
  type MultiplayerCompileResult,
  parseMultiplayerManifest,
  type RulesArtifact,
  validateRules,
} from '@sistemazero/core/multiplayer'
import {
  type StudioProjectMultiplayer,
  type StudioProjectMultiplayerEngineSwitch,
  StudioProjectMultiplayerSchema,
} from '@sistemazero/core/studio/project-multiplayer'
import { STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION } from '@sistemazero/core/studio/project-multiplayer-format'
import { multiplayerEngineDimension } from '../official-extensions/multiplayer/engineDimension'
import { type EditableStudioProject, isPythonProject } from './editableProject'
import type { Project } from './project'
import {
  assertProjectMultiplayerFormat,
  copyProjectJson,
  ProjectDocumentError,
  projectFormatVersion,
  SUPPORTED_PROJECT_FORMAT_VERSION,
} from './projectDocumentGuards'
import type { PythonProjectDocument } from './pythonProject'

/**
 * O registro Multiplayer do projeto (MP-31, parte local): a conferência completa, a situação e as
 * mudanças. Carregado sob demanda, só para projeto que tem o registro.
 *
 * ⚠️ Um registro válido é COERENTE, e só. A fonte das regras é o código, e quem autoriza uma
 * publicação é o servidor, que recompila o documento.
 *
 * ⚠️ A leitura da versão 1 precisa continuar estável: apertar `validateRules` ou os limites sem
 * uma versão nova faria projetos já salvos pararem de abrir.
 */

function refuse(path: string): never {
  throw new ProjectDocumentError(
    'invalid-document',
    'Os dados do Multiplayer guardados neste projeto não conferem. O original foi preservado.',
    `$.multiplayer${path}`,
  )
}

async function rulesHashOf(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array(bytes))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** Estrutura, limites globais, hash das regras e coerência do manifesto. Não altera o registro. */
export async function assertMultiplayerRecord(input: unknown): Promise<StudioProjectMultiplayer> {
  const captured = copyProjectJson(input)
  assertProjectMultiplayerFormat({ multiplayer: captured })
  const parsed = StudioProjectMultiplayerSchema.safeParse(captured)
  if (!parsed.success)
    return refuse(parsed.error.issues[0]?.path.map((part) => `.${String(part)}`).join('') ?? '')
  const record = parsed.data
  const rules = await assertRecordRules(record, '')
  if (record.version === STUDIO_PROJECT_MULTIPLAYER_ENGINE_SWITCH_VERSION)
    await assertEngineSwitch(record, rules)
  return record
}

/** As regras, o hash e o manifesto de um registro (ou do anterior guardado numa troca). */
async function assertRecordRules(
  record: StudioProjectMultiplayer,
  at: string,
): Promise<RulesArtifact | null> {
  if (record.rules === undefined) return null
  // `validateRules` aplica os limites globais (MULTIPLAYER_LIMITS_V1) e recusa campo desconhecido.
  const rules = validateRules(record.rules)
  if (!rules.ok) return refuse(`${at}.rules${rules.diagnostics[0]?.path.slice(1) ?? ''}`)
  if ((await rulesHashOf(canonicalRulesBytes(rules.value))) !== record.rulesHash)
    return refuse(`${at}.rulesHash`)

  if (record.manifest) {
    const manifest = parseMultiplayerManifest(record.manifest)
    if (!manifest.ok) return refuse(`${at}.manifest`)
    const modes = (value: readonly string[]) => [...value].sort().join()
    if (
      manifest.value.mode !== rules.value.mode ||
      modes(manifest.value.enabledModes) !== modes(rules.value.enabledModes)
    )
      return refuse(`${at}.manifest.mode`)
    if (multiplayerEngineDimension(record.engine.engineId) !== rules.value.dimension)
      return refuse(`${at}.rules.dimension`)
  }
  return rules.value
}

/** As partes das regras que o mapa de uma troca de motor cobre (as vagas vão à parte). */
export type MultiplayerRuleIdCategory = Exclude<
  keyof StudioProjectMultiplayerEngineSwitch['ids'],
  'slots'
>

/** Os ids de cada parte de uma cópia das regras, na ordem em que estão guardados. */
export function multiplayerRuleIds(
  rules: RulesArtifact,
): Record<MultiplayerRuleIdCategory, readonly (string | number)[]> {
  return {
    entities: rules.entities.map((item) => item.id),
    instances: rules.initialState.entities.map((item) => item.entityId),
    actions: rules.actions.map((item) => item.id),
    globals: rules.globals.map((item) => item.id),
    objectives: rules.objectives.map((item) => item.id),
    phases: rules.phases.map((item) => item.id),
    teams: rules.teams.map((item) => item.id),
    assets: rules.assets.map((item) => item.id),
  }
}

const sameIds = (a: readonly (string | number)[], b: readonly (string | number)[]) =>
  a.length === b.length && a.every((id) => b.includes(id))

/**
 * A troca de motor (versão 2): o mapa cobre EXATAMENTE os ids da cópia anterior, cada par leva ao
 * mesmo id (o mapa da versão 1 não renomeia nada: um motor que renomeasse precisaria de um mapa
 * novo e da migração do código) e, com as regras guardadas, os ids delas são os do mapa. As regras
 * guardadas já têm a dimensão do motor novo. O registro anterior passa pela mesma conferência.
 */
async function assertEngineSwitch(
  record: Extract<StudioProjectMultiplayer, { version: 2 }>,
  rules: RulesArtifact | null,
): Promise<void> {
  const { ids, removed, previous } = record.engineSwitch
  const categories = Object.keys(removed) as MultiplayerRuleIdCategory[]
  for (const category of categories)
    if (ids[category].some(([before, after]) => before !== after))
      refuse(`.engineSwitch.ids.${category}`)
  if (rules) {
    if (multiplayerEngineDimension(record.engine.engineId) !== rules.dimension)
      refuse('.rules.dimension')
    const now = multiplayerRuleIds(rules)
    for (const category of categories) {
      if (
        !sameIds(
          ids[category].map(([, after]) => after),
          now[category],
        )
      )
        refuse(`.engineSwitch.ids.${category}`)
    }
  }
  if (!previous) return
  // O esquema já recusa o anterior de um anterior (um passo só de desfazer).
  const before = await assertRecordRules(previous, '.engineSwitch.previous')
  const then = before ? multiplayerRuleIds(before) : null
  for (const category of categories) {
    const mapped = [...ids[category].map(([source]) => source), ...removed[category]]
    if (!sameIds(mapped, then?.[category] ?? [])) refuse(`.engineSwitch.ids.${category}`)
  }
}

/**
 * A situação do registro no projeto aberto. Nenhuma impede abrir ou editar: trocar o motor, o
 * código ou a extensão nunca pode inutilizar o projeto. Não existe "pronto para publicar".
 */
export type MultiplayerProjectStatus =
  | 'absent'
  | 'extension-unavailable'
  | 'engine-changed'
  | 'configuration-only'
  | 'server-check-required'

export function multiplayerProjectStatus(project: EditableStudioProject): MultiplayerProjectStatus {
  const record = project.multiplayer
  if (!record) return 'absent'
  const extensions = project.installedExtensions
  if (
    !extensions.some(
      (item) => item.id === 'multiplayer' && item.version === MULTIPLAYER_AUTHORING_VERSION,
    )
  )
    return 'extension-unavailable'
  const engines = extensions.filter((item) => Object.hasOwn(MULTIPLAYER_ENGINE_LANGUAGES, item.id))
  const language = isPythonProject(project) ? 'python' : 'javascript'
  // Um Pro pode usar o motor sem declará-lo como extensão; o servidor confere o inventário.
  const sameEngine =
    engines.length === 0
      ? project.kind === 'pro'
      : engines.length === 1 &&
        engines[0]!.id === record.engine.engineId &&
        engines[0]!.version === record.engine.engineVersion
  if (!sameEngine || record.engine.language !== language) return 'engine-changed'
  return record.rules ? 'server-check-required' : 'configuration-only'
}

/**
 * A escolha de quem cria. Não compila nem inventa hash. Se o mínimo de jogadores ou a versão do
 * motor muda, o manifesto antigo deixa de valer e sai; a cópia das regras fica.
 *
 * Trocar o MOTOR por aqui é recusado: a troca precisa do mapa explícito dos ids e da cópia do
 * registro anterior (`multiplayerEngineSwitch.ts`). Uma configuração nova encerra uma troca
 * guardada (o registro volta à versão 1, sem o desfazer); sem mudança, o registro fica como está.
 */
export function multiplayerConfiguration(
  current: StudioProjectMultiplayer | undefined,
  configuration: { minimumPlayers: 2 | 3 | 4; engine: EngineSelection },
): StudioProjectMultiplayer {
  const { engineId, language, engineVersion } = configuration.engine
  if (current !== undefined && current.engine.engineId !== engineId)
    throw new ProjectDocumentError(
      'invalid-document',
      'Para trocar o motor, troque a extensão do motor e leve o Multiplayer junto. Nada mudou.',
      '$.multiplayer.engine',
    )
  const unchanged =
    current !== undefined &&
    current.minimumPlayers === configuration.minimumPlayers &&
    current.engine.engineId === engineId &&
    current.engine.language === language &&
    current.engine.engineVersion === engineVersion
  if (unchanged) return StudioProjectMultiplayerSchema.parse(current)
  const { minimumPlayers: _minimum, engine: _engine, rules, rulesHash } = current ?? {}
  return StudioProjectMultiplayerSchema.parse({
    version: 1,
    minimumPlayers: configuration.minimumPlayers,
    engine: { engineId, language, engineVersion },
    ...(rules !== undefined ? { rules, rulesHash } : {}),
  })
}

/**
 * A cópia de uma compilação do servidor. O formato do objeto não prova de onde ele veio: o
 * resultado passa pela mesma conferência de um arquivo importado. A evidência não é guardada,
 * porque o `projectHash` cobre o documento inteiro e muda quando esta cópia entra.
 */
export async function compiledMultiplayerRecord(
  result: MultiplayerCompileResult,
): Promise<StudioProjectMultiplayer> {
  if (!result.ok)
    throw new ProjectDocumentError(
      'invalid-document',
      'Corrija as regras do Multiplayer antes de guardar o resultado.',
      '$.multiplayer',
    )
  const { engineId, language, engineVersion } = result.manifest.engine
  return assertMultiplayerRecord({
    version: 1,
    minimumPlayers: result.manifest.minimumPlayers,
    engine: { engineId, language, engineVersion },
    rules: result.rules,
    rulesHash: result.manifest.rulesHash,
    manifest: result.manifest,
  })
}

/** Guarda ou apaga (`null`) um registro já conferido. Só o formato 3 tem lugar para ele. */
export function projectWithMultiplayer(
  project: Project,
  record: StudioProjectMultiplayer | null,
): Project
export function projectWithMultiplayer(
  project: PythonProjectDocument,
  record: StudioProjectMultiplayer | null,
): PythonProjectDocument
export function projectWithMultiplayer(
  project: EditableStudioProject,
  record: StudioProjectMultiplayer | null,
): EditableStudioProject {
  if (projectFormatVersion(project) !== SUPPORTED_PROJECT_FORMAT_VERSION)
    throw new ProjectDocumentError(
      'migration-required',
      'Este projeto precisa ser convertido antes de guardar o Multiplayer.',
    )
  if (record) return { ...project, multiplayer: record }
  if (isPythonProject(project)) {
    if (project.kind === 'classic') {
      const { multiplayer: _multiplayer, ...rest } = project
      return rest
    }
    const { multiplayer: _multiplayer, ...rest } = project
    return rest
  }
  const { multiplayer: _multiplayer, ...rest } = project
  return rest
}
